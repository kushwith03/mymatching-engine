import { Queue, Worker, Job } from 'bullmq';
import { Redis } from 'ioredis';
import * as trustOutcomeService from '../modules/trust/trust.outcome.service.js';
import * as reviewService from '../modules/review/review.service.js';
import * as activityService from '../modules/activity/activity.service.js';
import * as participationAutomationService from '../modules/participation/participation.automation.service.js';
import * as notificationService from '../modules/notification/notification.service.js';
import { NotificationType } from '../modules/notification/notification.types.js';
import { ReminderType } from '../modules/activity/activity.reminder.service.js';
import * as activityRecurringService from '../modules/activity/activity.recurring.service.js';
import * as clubNotificationService from '../modules/club/club.notification.service.js';
import db from '../database/knex.js';
import logger from '../utils/logger.js';
import { Sentry } from '../utils/sentry.js';

const connection = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
  retryStrategy: (times) => {
    // Exponential backoff: 50ms, 100ms, 200ms... capped at 2000ms
    return Math.min(times * 50, 2000);
  },
});

connection.on('connect', () => {
  logger.info('Trust Worker: Connected to Redis');
});

connection.on('error', (err) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if ((err as any).code === 'ECONNREFUSED') return; // Silence logs
  logger.error('Trust Worker: Redis Error', err);
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const trustQueue = new Queue('trust-jobs', { connection: connection as any });

// Silence queue errors to prevent process crash
// eslint-disable-next-line @typescript-eslint/no-explicit-any
trustQueue.on('error', (err: any) => {
  if (err.code === 'ECONNREFUSED') return;
});

export const startTrustWorker = () => {
  try {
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

        if (job.name === 'expire-ghosted-requests') {
          logger.info('Worker: Running expire ghosted requests sweep');
          await participationAutomationService.expireGhostedRequests();
        }

        if (job.name === 'process-recurring-activities') {
          logger.info('Worker: Running recurring activities sweep');
          await activityRecurringService.processRecurringActivities();
        }

        if (job.name === 'process-waitlist-promotions') {
          const { activityId } = job.data;
          logger.info(`Worker: Processing waitlist for activity ${activityId}`);
          await participationAutomationService.processWaitlistPromotions(activityId);
        }

        if (job.name === 'send-activity-reminder') {
          const { activityId, type, expectedStartTime } = job.data;

          // 1. Fetch current activity state
          const activity = await db('activities')
            .where({ id: activityId })
            .whereNull('deleted_at')
            .first();

          // 2. Safety/Idempotency Checks
          if (!activity) return; // Activity deleted
          if (['CANCELLED', 'COMPLETED'].includes(activity.status)) return; // No point reminding

          // If start_time has changed, this specific reminder job is stale
          // (a new set of jobs would have been scheduled by the update service)
          if (new Date(activity.start_time).toISOString() !== expectedStartTime) {
            logger.info(`Worker: Skipping stale reminder for ${activityId} (Time changed)`);
            return;
          }

          // 3. Fetch Recipients (Approved Participants + Host)
          const participants = await db('activity_participants')
            .where({ activity_id: activityId, status: 'APPROVED' })
            .select('user_id');

          const recipientIds = [
            ...new Set([activity.host_id, ...participants.map((p) => p.user_id)]),
          ];

          // 4. Send Notifications
          const reminderMessages: Record<ReminderType, { title: string; body: string }> = {
            [ReminderType.T_MINUS_24H]: {
              title: '📅 24h Reminder',
              body: `Your activity "${activity.title}" starts in 24 hours. Get ready!`,
            },
            [ReminderType.T_MINUS_3H]: {
              title: '🕒 3h to Launch',
              body: `"${activity.title}" starts in 3 hours. Check the coordination board for updates.`,
            },
            [ReminderType.T_MINUS_1H]: {
              title: '⚡ 1 Hour Alert',
              body: `Prepare to head out! "${activity.title}" starts in 1 hour.`,
            },
            [ReminderType.STARTING_NOW]: {
              title: '📍 Activity Starting',
              body: `It's time! "${activity.title}" is starting now. Don't forget to check in via GPS!`,
            },
          };

          const message = reminderMessages[type as ReminderType];

          await Promise.all(
            recipientIds.map((userId) =>
              notificationService.createNotification({
                recipient_id: userId,
                type: NotificationType.COORDINATION_UPDATE, // Using coordination type for high-visibility
                title: message.title,
                body: message.body,
                activity_id: activityId,
              }),
            ),
          );

          logger.info(
            `Worker: Sent ${type} reminders for ${activityId} to ${recipientIds.length} users`,
          );
        }

        if (job.name === 'dispatch-club-announcement') {
          const { clubId, userId, payloadContent, postId, clubName } = job.data;
          logger.info(`Worker: Dispatching announcements for club ${clubId} from post ${postId}`);
          await clubNotificationService.dispatchAnnouncement(
            clubId,
            userId,
            payloadContent,
            postId,
            clubName,
          );
        }
      },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      { connection: connection as any },
    );

    // Schedule auto-completion every 30 minutes
    trustQueue
      .add(
        'auto-complete-activities',
        {},
        {
          repeat: { every: 30 * 60 * 1000 },
        },
      )
      .catch(() => {}); // Catch silent failures

    trustQueue
      .add(
        'expire-ghosted-requests',
        {},
        {
          repeat: { every: 30 * 60 * 1000 },
        },
      )
      .catch(() => {}); // Catch silent failures

    // Schedule recurring activities check every day
    trustQueue
      .add(
        'process-recurring-activities',
        {},
        {
          repeat: { every: 24 * 60 * 60 * 1000 },
        },
      )
      .catch(() => {}); // Catch silent failures

    worker.on('completed', (job) => {
      logger.info(`Worker: Job ${job.id} completed`);
    });

    worker.on('failed', (job, err) => {
      logger.error(`Worker: Job ${job?.id} failed with ${err.message}`);
      Sentry.captureException(err, {
        extra: { jobId: job?.id, jobName: job?.name, jobData: job?.data },
      });
    });

    worker.on('error', (err) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ((err as any).code === 'ECONNREFUSED') return;
    });

    return worker;
  } catch {
    logger.warn('Trust Worker: Failed to initialize worker logic.');
    return null;
  }
};

export const closeTrustWorker = async () => {
  try {
    await trustQueue.close();
    connection.disconnect();
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (err) {}
};
