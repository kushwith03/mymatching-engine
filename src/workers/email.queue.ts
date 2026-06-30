import { Queue } from 'bullmq';
import { createBullConnection } from '../database/bullmq-redis.js';
import logger from '../utils/logger.js';

export const emailQueue = new Queue('email-queue', {
  connection: createBullConnection('EmailQueue'),
});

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
      },
    );
    logger.info(`Queued welcome email for: ${email}`);
  } catch (error) {
    logger.error('Failed to queue welcome email', { error, email });
  }
};
