import db from '../../database/knex.js';
import { AttendanceOutcome, RestrictionType, TRUST_CONFIG } from './trust.types.js';

export const createRestriction = async (params: {
  user_id: string;
  type: RestrictionType;
  durationHours: number;
  reason?: string;
  trx?: any;
}) => {
  const connection = params.trx || db;
  const expiresAt = new Date(Date.now() + params.durationHours * 60 * 60 * 1000);

  const [restriction] = await connection('user_restrictions')
    .insert({
      user_id: params.user_id,
      type: params.type,
      reason: params.reason,
      expires_at: expiresAt,
      is_active: true,
    })
    .returning('*');

  return restriction;
};

export const getActiveRestrictions = async (userId: string) => {
  return await db('user_restrictions')
    .where({ user_id: userId, is_active: true })
    .where('expires_at', '>', new Date());
};

export const deactivateExpiredRestrictions = async () => {
  await db('user_restrictions')
    .where('expires_at', '<=', new Date())
    .update({ is_active: false });
};
