import * as notificationRepository from './notification.repository.js';
import { CreateNotificationDTO, Notification, NotificationType } from './notification.types.js';
import db from '../../database/knex.js';
import { notificationQueue } from '../../workers/notification.queue.js';

export const createNotification = async (
  data: CreateNotificationDTO,
  trx?: any,
): Promise<Notification> => {
  // Deduplication logic for 'JOIN_REQUEST' and status flips
  if (data.type === NotificationType.JOIN_REQUEST) {
    const existing = await db('notifications')
      .where({
        recipient_id: data.recipient_id,
        activity_id: data.activity_id,
        type: NotificationType.JOIN_REQUEST,
        is_read: false,
      })
      .where('created_at', '>', new Date(Date.now() - 60 * 60 * 1000)) // Last hour
      .first();

    if (existing) {
      // Logic for "User A and 2 others" can be added here by updating the existing notification body
      // For MVP, we'll just skip creating a duplicate toast/feed item if one is already unread
      return existing;
    }
  }

  return await notificationRepository.create(data, trx);
};

export const listMyNotifications = async (
  userId: string,
  limit?: number,
  offset?: number,
): Promise<Notification[]> => {
  return await notificationRepository.listForUser(userId, limit, offset);
};

export const getMyUnreadCount = async (userId: string): Promise<number> => {
  return await notificationRepository.getUnreadCount(userId);
};

export const markAsRead = async (id: string, userId: string): Promise<void> => {
  await notificationRepository.markAsRead(id, userId);
};

export const markAllAsRead = async (userId: string): Promise<void> => {
  await notificationRepository.markAllAsRead(userId);
};

export const markAllAsSeen = async (userId: string): Promise<void> => {
  await notificationRepository.markAllAsSeen(userId);
};

export const queueNotification = async (payload: CreateNotificationDTO) => {
  await notificationQueue.add(
    'dispatch-notification',
    { payload },
    {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 1000,
      },
    },
  );
};
