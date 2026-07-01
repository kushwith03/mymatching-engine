import { trustQueue } from '../../workers/trust.worker.js';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import db from '../../database/knex.js';
import logger from '../../utils/logger.js';

export enum ReminderType {
  T_MINUS_24H = 'T_MINUS_24H',
  T_MINUS_3H = 'T_MINUS_3H',
  T_MINUS_1H = 'T_MINUS_1H',
  STARTING_NOW = 'STARTING_NOW',
}

interface ReminderConfig {
  type: ReminderType;
  delayMs: (startTime: Date) => number;
}

const REMINDER_CONFIGS: ReminderConfig[] = [
  {
    type: ReminderType.T_MINUS_24H,
    delayMs: (start) => start.getTime() - Date.now() - 24 * 60 * 60 * 1000,
  },
  {
    type: ReminderType.T_MINUS_3H,
    delayMs: (start) => start.getTime() - Date.now() - 3 * 60 * 60 * 1000,
  },
  {
    type: ReminderType.T_MINUS_1H,
    delayMs: (start) => start.getTime() - Date.now() - 1 * 60 * 60 * 1000,
  },
  {
    type: ReminderType.STARTING_NOW,
    delayMs: (start) => start.getTime() - Date.now(),
  },
];

/**
 * Schedules all relevant reminders for an activity.
 * Logic:
 * 1. For each reminder type, calculate the target time.
 * 2. If the target time is in the future, schedule a job.
 * 3. Use a deterministic job ID (activityId + type + startTime) to prevent duplicates
 *    even if this function is called multiple times (idempotency).
 */
export const scheduleActivityReminders = async (activityId: string, startTime: Date) => {
  try {
    for (const config of REMINDER_CONFIGS) {
      const delay = config.delayMs(startTime);

      // Only schedule if the reminder time is in the future
      if (delay > 0) {
        // Job ID format: rem-act_id-type-timestamp
        // Including timestamp ensures that if start_time changes, we get new jobs
        const jobId = `rem-${activityId}-${config.type}-${startTime.getTime()}`;

        await trustQueue.add(
          'send-activity-reminder',
          { activityId, type: config.type, expectedStartTime: startTime.toISOString() },
          {
            delay,
            jobId,
            removeOnComplete: true,
            removeOnFail: { age: 24 * 3600 }, // Keep failed jobs for 24h for debugging
          },
        );
      }
    }
    logger.info(`Scheduled reminders for activity ${activityId}`);
  } catch (error) {
    logger.error(`Failed to schedule reminders for activity ${activityId}`, error);
  }
};

/**
 * Handles activity cancellation or deletion by removing pending reminders.
 * Note: BullMQ doesn't support easy "bulk delete by prefix" for delayed jobs
 * without iterating, but since we use deterministic IDs, we can't easily
 * find them all unless we know the exact timestamp.
 *
 * Better approach: The worker check activity status before sending.
 */
export const cancelActivityReminders = async (activityId: string) => {
  // Real-time cancellation is handled by the "idempotency check" in the worker.
  // We check if activity is still OPEN/FULL and hasn't been deleted.
  logger.info(`Reminders for ${activityId} will be ignored by worker due to status change.`);
};
