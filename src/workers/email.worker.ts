import { Worker, Job } from 'bullmq';
import logger from '../utils/logger.js';
import { sendWelcomeEmail } from '../modules/email/email.service.js';
import { WelcomeEmailJobData } from './email.queue.js';
import { createBullConnection } from '../database/bullmq-redis.js';

import { config } from '../config/index.js';

export const startEmailWorker = () => {
  const emailWorker = new Worker<WelcomeEmailJobData>(
    'email-queue',
    async (job: Job<WelcomeEmailJobData>) => {
      logger.info(`Processing email job ${job.id} for ${job.data.email}`);

      if (job.name === 'welcome-email') {
        await sendWelcomeEmail(job.data.email, job.data.displayName);
      }
    },
    {
      connection: createBullConnection('EmailWorker'),
      concurrency: 5, // Send up to 5 emails concurrently
    },
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  emailWorker.on('error', (err: any) => {
    if (err.code === 'ECONNREFUSED' && config.nodeEnv !== 'production') return;
    logger.error('Email worker error:', err);
  });

  emailWorker.on('completed', (job) => {
    logger.info(`Email job ${job.id} completed successfully`);
  });

  emailWorker.on('failed', (job, err) => {
    logger.error(`Email job ${job?.id} failed:`, err);
  });

  return emailWorker;
};
