import db from '../../database/knex.js';
import { Notification, CreateNotificationDTO } from './notification.types.js';

export const create = async (data: CreateNotificationDTO, trx?: any): Promise<Notification> => {
  const connection = trx || db;
  const [notification] = await connection('notifications')
    .insert({
      ...data,
      metadata: data.metadata ? JSON.stringify(data.metadata) : null,
    })
    .returning('*');
  return notification;
};

export const listForUser = async (userId: string, limit = 50, offset = 0): Promise<Notification[]> => {
  return await db('notifications')
    .where({ recipient_id: userId })
    .whereNull('deleted_at')
    .orderBy('created_at', 'desc')
    .limit(limit)
    .offset(offset);
};

export const getUnreadCount = async (userId: string): Promise<number> => {
  const result = await db('notifications')
    .where({ recipient_id: userId, is_read: false })
    .whereNull('deleted_at')
    .count('id as count')
    .first();
  return parseInt(result?.count as string) || 0;
};

export const markAsRead = async (id: string, userId: string): Promise<void> => {
  await db('notifications')
    .where({ id, recipient_id: userId })
    .update({ is_read: true, updated_at: new Date() });
};

export const markAllAsRead = async (userId: string): Promise<void> => {
  await db('notifications')
    .where({ recipient_id: userId, is_read: false })
    .update({ is_read: true, updated_at: new Date() });
};

export const deleteOldNotifications = async (days: number): Promise<number> => {
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return await db('notifications')
    .where('created_at', '<', cutoff)
    .del();
};
