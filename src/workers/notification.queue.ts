import { Queue } from 'bullmq';
import { createBullConnection } from '../database/bullmq-redis.js';

export const notificationQueue = new Queue('notification-queue', { 
  connection: createBullConnection('NotificationQueue') 
});
