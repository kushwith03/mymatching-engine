import crypto from 'crypto';
import db from '../../database/knex.js';
import { config } from '../../config/index.js';
import { hashPassword } from './password.service.js';
import { sendPasswordResetEmail } from '../email/email.service.js';

export const generatePasswordResetToken = async (email: string) => {
  const user = await db('users').where({ primary_email: email }).first();
  if (!user) {
    // Return silently to prevent email enumeration
    return;
  }

  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

  await db('password_reset_tokens').insert({
    user_id: user.id,
    token_hash: tokenHash,
    expires_at: expiresAt,
  });

  const resetUrl = `\${config.frontendUrl}/reset-password?token=\${token}`;
  await sendPasswordResetEmail(email, resetUrl);
};

export const executePasswordReset = async (token: string, newPassword: string) => {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  
  return await db.transaction(async (trx) => {
    const resetRecord = await trx('password_reset_tokens')
      .where({ token_hash: tokenHash })
      .where('expires_at', '>', new Date())
      .first();

    if (!resetRecord) {
      throw new Error('INVALID_TOKEN');
    }

    const hashedPassword = await hashPassword(newPassword);
    
    await trx('users')
      .where({ id: resetRecord.user_id })
      .update({ password_hash: hashedPassword });

    await trx('password_reset_tokens')
      .where({ user_id: resetRecord.user_id })
      .del();
      
    // Revoke all existing sessions
    await trx('refresh_tokens').where({ user_id: resetRecord.user_id }).del();
  });
};
