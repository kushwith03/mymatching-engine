import { Queue } from 'bullmq';
import { config } from '../config/index.js';
import { Redis } from 'ioredis';
import logger from '../utils/logger.js';

const connection = new Redis(config.redis.url, {
  maxRetriesPerRequest: null,
});

connection.on('error', (err: any) => {
  if (err.code === 'ECONNREFUSED') return;
  logger.error('Email Queue Redis Connection Error:', err);
});

export const emailQueue = new Queue('email-queue', { connection: connection as any });

export interface WelcomeEmailJobData {
  email: string;
  displayName: string;
}

export const queueWelcomeEmail = async (email: string, displayName: string): Promise<void> => {
  try {
    await emailQueue.add(
      'welcome-email',
      { email, displayName },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000, // 5s, 10s, 20s
        },
        removeOnComplete: true,
      }
    );
    logger.info(`Queued welcome email for: ${email}`);
  } catch (error) {
    logger.error('Failed to queue welcome email', { error, email });
  }
};
