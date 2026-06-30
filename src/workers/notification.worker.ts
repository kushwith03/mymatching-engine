import { Worker, Job } from 'bullmq';
import logger from '../utils/logger.js';
import * as notificationService from '../modules/notification/notification.service.js';
import { CreateNotificationDTO } from '../modules/notification/notification.types.js';
import { createBullConnection } from '../database/bullmq-redis.js';
import { config } from '../config/index.js';

export interface NotificationJobData {
  payload: CreateNotificationDTO;
}

export const startNotificationWorker = () => {
  const notificationWorker = new Worker<NotificationJobData>(
    'notification-queue',
    async (job: Job<NotificationJobData>) => {
      logger.info(
        `Processing notification job ${job.id} for user ${job.data.payload?.recipient_id}`,
      );

      if (job.name === 'dispatch-notification') {
        await notificationService.createNotification(job.data.payload);
      }
    },
    {
      connection: createBullConnection('NotificationWorker'),
      concurrency: 5,
    },
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  notificationWorker.on('error', (err: any) => {
    if (err.code === 'ECONNREFUSED' && config.nodeEnv !== 'production') return;
    logger.error('Notification worker error:', err);
  });

  notificationWorker.on('completed', (job) => {
    logger.info(`Notification job ${job.id} completed successfully`);
  });

  notificationWorker.on('failed', (job, err) => {
    logger.error(`Notification job ${job?.id} failed:`, err);
  });

  return notificationWorker;
};
