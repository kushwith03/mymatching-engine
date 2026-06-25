import { Worker, Job } from 'bullmq';
import { Redis } from 'ioredis';
import { config } from '../config/index.js';
import logger from '../utils/logger.js';
import { sendWelcomeEmail } from '../modules/email/email.service.js';
import { WelcomeEmailJobData } from './email.queue.js';

const connection = new Redis(config.redis.url, {
  maxRetriesPerRequest: null,
});

export const emailWorker = new Worker<WelcomeEmailJobData>(
  'email-queue',
  async (job: Job<WelcomeEmailJobData>) => {
    logger.info(`Processing email job ${job.id} for ${job.data.email}`);
    
    if (job.name === 'welcome-email') {
      await sendWelcomeEmail(job.data.email, job.data.displayName);
    }
  },
  { 
    connection: connection as any,
    concurrency: 5, // Send up to 5 emails concurrently
  }
);
emailWorker.on('error', (err: any) => {
  if (err.code === 'ECONNREFUSED') return;
  logger.error('Email worker error:', err);
});

emailWorker.on('completed', (job) => {
  logger.info(`Email job ${job.id} completed successfully`);
});

emailWorker.on('failed', (job, err) => {
  logger.error(`Email job ${job?.id} failed:`, err);
});
