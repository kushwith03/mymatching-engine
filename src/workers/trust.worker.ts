import { Queue, Worker, Job } from 'bullmq';
import { Redis } from 'ioredis';
import * as trustOutcomeService from '../modules/trust/trust.outcome.service.js';
import * as reviewService from '../modules/review/review.service.js';
import logger from '../utils/logger.js';

const connection = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});

export const trustQueue = new Queue('trust-jobs', { connection: connection as any });

export const startTrustWorker = () => {
  const worker = new Worker(
    'trust-jobs',
    async (job: Job) => {
      if (job.name === 'process-activity-outcomes') {
        const { activityId } = job.data;
        logger.info(`Worker: Processing outcomes for activity ${activityId}`);
        await trustOutcomeService.processActivityOutcomes(activityId);
      }

      if (job.name === 'release-review-visibility') {
        const { reviewId } = job.data;
        logger.info(`Worker: Releasing visibility for review ${reviewId}`);
        await reviewService.releaseVisibility(reviewId);
      }
    },
    { connection: connection as any }
  );

  worker.on('completed', (job) => {
    logger.info(`Worker: Job ${job.id} completed`);
  });

  worker.on('failed', (job, err) => {
    logger.error(`Worker: Job ${job?.id} failed with ${err.message}`);
  });

  return worker;
};
