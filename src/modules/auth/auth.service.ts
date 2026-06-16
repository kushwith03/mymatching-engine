import jwt from 'jsonwebtoken';
import { config } from '../../config/index.js';
import db from '../../database/knex.js';
import logger from '../../utils/logger.js';
import * as userService from '../user/user.service.js';
import * as trustTierService from '../trust/trust.tier.service.js';
import * as trustService from '../trust/trust.service.js';
import { TrustEventType } from '../trust/trust.types.js';

export const resolveOTPUser = async (
  phone: string,
  currentUserId?: string,
  ip?: string,
  userAgent?: string,
) => {
  return await db.transaction(async (trx) => {
    const existingIdentity = await userService.findIdentity('OTP', phone, trx);
    const phoneOwner = await userService.findByPhoneNumber(phone, trx);

    let resolvedUser;
    if (currentUserId) {
      if (phoneOwner && phoneOwner.id !== currentUserId) {
        throw new Error('PHONE_COLLISION');
      }

      // Safely handle phone changes by removing old OTP records for this user
      await trx('user_identities')
        .where({ user_id: currentUserId, provider: 'OTP' })
        .del();

      await userService.linkIdentity(currentUserId, 'OTP', phone, null, trx);

      await userService.update(currentUserId, { phone_number: phone }, trx);
      await trustTierService.recalculateIdentityTier(currentUserId, trx);
      resolvedUser = await userService.findById(currentUserId, trx);
    } else {
      if (phoneOwner) {
        if (!existingIdentity) {
          await userService.linkIdentity(phoneOwner.id, 'OTP', phone, null, trx);
        }
        await trustTierService.recalculateIdentityTier(phoneOwner.id, trx);
        resolvedUser = await userService.findById(phoneOwner.id, trx);
      } else {
        const newUser = await userService.create(phone, null, null, null, trx);
        await userService.linkIdentity(newUser.id, 'OTP', phone, null, trx);
        await trustTierService.recalculateIdentityTier(newUser.id, trx);

        await trustService.logTrustEvent({
          user_id: newUser.id,
          event_type: TrustEventType.ACCOUNT_CREATED,
          points_delta: 0,
          reason: 'Welcome to MyMatching',
          trx,
        });

        resolvedUser = newUser;
      }
    }

    const activeRequiredPolicies = await trx('policies').where({
      is_active: true,
      policy_scope: 'GLOBAL_REQUIRED',
    });

    if (activeRequiredPolicies.length > 0) {
      const agreements = activeRequiredPolicies.map((policy) => ({
        user_id: (resolvedUser as any).id,
        policy_id: policy.id,
        policy_version: policy.version,
        ip_address: ip,
        user_agent: userAgent,
      }));

      await trx('user_agreements')
        .insert(agreements)
        .onConflict(['user_id', 'policy_id', 'policy_version'])
        .ignore();
    }

    return resolvedUser;
  });
};

export const generateOTP = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

export const storeOTP = async (phoneNumber: string, code: string): Promise<void> => {
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
  await db('otp_codes').insert({
    phone_number: phoneNumber,
    code,
    expires_at: expiresAt,
  });

  // In a real app, send SMS here
  logger.info(`OTP for ${phoneNumber}: ${code}`);
};

export const verifyOTP = async (phoneNumber: string, code: string): Promise<boolean> => {
  const otp = await db('otp_codes')
    .where({ phone_number: phoneNumber, code })
    .where('expires_at', '>', new Date())
    .orderBy('created_at', 'desc')
    .first();

  if (!otp) return false;

  // Clean up used OTP
  await db('otp_codes').where({ phone_number: phoneNumber }).del();

  return true;
};

export const generateTokens = (userId: string) => {
  const accessToken = jwt.sign({ sub: userId }, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessExpiry as any,
  });
  const refreshToken = jwt.sign({ sub: userId }, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiry as any,
  });
  return { accessToken, refreshToken };
};

export const storeRefreshToken = async (userId: string, token: string): Promise<void> => {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
  await db('refresh_tokens').insert({
    user_id: userId,
    token,
    expires_at: expiresAt,
  });
};

export const revokeRefreshToken = async (token: string): Promise<void> => {
  await db('refresh_tokens').where({ token }).del();
};

export class TokenReuseError extends Error {
  constructor(public userId: string) {
    super('Token reuse detected');
    this.name = 'TokenReuseError';
  }
}

export const verifyRefreshToken = async (token: string): Promise<string | null> => {
  try {
    const payload = jwt.verify(token, config.jwt.refreshSecret) as { sub: string };
    const storedToken = await db('refresh_tokens')
      .where({ token, user_id: payload.sub })
      .where('expires_at', '>', new Date())
      .first();

    if (!storedToken) {
      // The token is mathematically valid but not in the DB.
      // This indicates it was previously revoked and is being reused.
      throw new TokenReuseError(payload.sub);
    }

    return payload.sub;
  } catch (error) {
    if (error instanceof TokenReuseError) {
      throw error;
    }
    return null;
  }
};

export const revokeAllUserSessions = async (userId: string): Promise<void> => {
  await db('refresh_tokens').where({ user_id: userId }).del();
};
