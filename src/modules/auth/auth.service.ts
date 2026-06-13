import jwt from 'jsonwebtoken';
import { config } from '../../config/index.js';
import db from '../../database/knex.js';
import logger from '../../utils/logger.js';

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
