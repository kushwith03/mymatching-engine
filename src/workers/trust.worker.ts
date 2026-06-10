import { Queue, Worker, Job } from 'bullmq';
import { Redis } from 'ioredis';
import * as trustOutcomeService from '../modules/trust/trust.outcome.service.js';
import * as reviewService from '../modules/review/review.service.js';
import * as activityService from '../modules/activity/activity.service.js';
import logger from '../utils/logger.js';

const connection = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});

export const trustQueue = new Queue('trust-jobs', { connection: connection as any });

export const startTrustWorker = () => {
  if (!connection.status || connection.status !== 'ready') {
    logger.warn('Worker skipped: Redis connection not ready');
    return null;
  }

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

      if (job.name === 'auto-complete-activities') {
        logger.info('Worker: Running auto-completion sweep');
        await activityService.processAutoCompletion();
      }
    },
    { connection: connection as any }
  );

  // Schedule auto-completion every 30 minutes
  trustQueue.add('auto-complete-activities', {}, {
    repeat: { every: 30 * 60 * 1000 },
  });

  worker.on('completed', (job) => {
    logger.info(`Worker: Job ${job.id} completed`);
  });

  worker.on('failed', (job, err) => {
    logger.error(`Worker: Job ${job?.id} failed with ${err.message}`);
  });

  return worker;
};
