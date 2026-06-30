import db from '../../database/knex.js';
import logger from '../../utils/logger.js';
import * as userService from '../user/user.service.js';
import * as trustTierService from '../trust/trust.tier.service.js';
import * as trustService from '../trust/trust.service.js';
import { TrustEventType } from '../trust/trust.types.js';
import { hashPassword } from './password.service.js';
import { queueWelcomeEmail } from '../../workers/email.queue.js';
import * as notificationService from '../notification/notification.service.js';
import { NotificationType } from '../notification/notification.types.js';

export const registerWithEmail = async (
  email: string,
  password: string,
  displayName: string,
  username: string,
  interests: string[] | null,
  ip?: string,
  userAgent?: string,
) => {
  return await db.transaction(async (trx) => {
    const existingUser = await userService.findByPrimaryEmail(email, trx);
    if (existingUser) {
      throw new Error('EMAIL_EXISTS');
    }

    const hashedPassword = await hashPassword(password);
    const newUser = await userService.create(
      {
        primaryEmail: email,
        displayName,
        username,
        interests,
        passwordHash: hashedPassword,
      },
      trx,
    );

    await trustTierService.recalculateIdentityTier(newUser.id, trx);

    await trustService.logTrustEvent({
      user_id: newUser.id,
      event_type: TrustEventType.ACCOUNT_CREATED,
      points_delta: 0,
      reason: 'Welcome to MyMatching',
      trx,
    });

    const activeRequiredPolicies = await trx('policies').where({
      is_active: true,
      policy_scope: 'GLOBAL_REQUIRED',
    });

    if (activeRequiredPolicies.length > 0) {
      const agreements = activeRequiredPolicies.map((policy) => ({
        user_id: newUser.id,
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

    // Queue the welcome email in the background so it doesn't block the request
    await queueWelcomeEmail(email, displayName);

    await notificationService.queueNotification({
      recipient_id: newUser.id,
      type: NotificationType.SYSTEM_ALERT,
      title: 'Welcome to MyMatching! 🎉',
      body: 'Your journey begins here. Build your Trust Score and start matching!',
    });

    return await userService.findById(newUser.id, trx);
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
  logger.debug(`OTP for ${phoneNumber}: ${code}`);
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

export const linkPhoneToAccount = async (userId: string, phone: string, code: string) => {
  return await db.transaction(async (trx) => {
    const isValidOTP = await verifyOTP(phone, code);
    if (!isValidOTP) {
      throw new Error('INVALID_OTP');
    }

    const phoneOwner = await userService.findByPhoneNumber(phone, trx);
    if (phoneOwner && phoneOwner.id !== userId) {
      throw new Error('PHONE_COLLISION');
    }

    // Clear old OTP links if any exist for this user
    await trx('user_identities').where({ user_id: userId, provider: 'OTP' }).del();

    await userService.linkIdentity(userId, 'OTP', phone, null, trx);
    await userService.update(userId, { phone_number: phone }, trx);
    await trustTierService.recalculateIdentityTier(userId, trx);

    await notificationService.queueNotification({
      recipient_id: userId,
      type: NotificationType.IDENTITY_VERIFIED,
      title: 'Mobile Verified',
      body: 'Your mobile number has been verified. You can now host and join activities!',
    });

    return await userService.findById(userId, trx);
  });
};
