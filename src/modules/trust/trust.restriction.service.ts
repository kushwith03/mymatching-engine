import db from '../../database/knex.js';
import { AttendanceOutcome, RestrictionType, TRUST_CONFIG } from './trust.types.js';

import * as notificationService from '../notification/notification.service.js';
import { NotificationType } from '../notification/notification.types.js';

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

  await notificationService.createNotification(
    {
      recipient_id: params.user_id,
      type: NotificationType.ACCOUNT_RESTRICTED,
      title: 'Account Restricted',
      body: `A restriction has been applied to your account: ${params.reason || 'Safety Policy Violation'}. It expires on ${expiresAt.toLocaleString()}.`,
      metadata: { restriction_id: restriction.id },
    },
    connection,
  );

  return restriction;
};

export const getActiveRestrictions = async (userId: string) => {
  return await db('user_restrictions')
    .where({ user_id: userId, is_active: true })
    .where('expires_at', '>', new Date());
};

export const deactivateExpiredRestrictions = async () => {
  await db('user_restrictions').where('expires_at', '<=', new Date()).update({ is_active: false });
};
