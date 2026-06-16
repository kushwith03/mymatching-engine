import db from '../../database/knex.js';
import * as participationRepository from './participation.repository.js';
import * as capacityService from './participation.capacity.service.js';
import * as attendanceService from '../attendance/attendance.service.js';
import * as notificationService from '../notification/notification.service.js';
import { NotificationType } from '../notification/notification.types.js';
import logger from '../../utils/logger.js';

export const processWaitlistPromotions = async (activityId: string) => {
  return await db.transaction(async (trx) => {
    const activity = await trx('activities').where({ id: activityId }).first();
    if (!activity) return;

    if (activity.status !== 'OPEN') return;

    const availableSlots = activity.max_participants - activity.approved_count;
    if (availableSlots <= 0) return;

    // Get the next N users from the waitlist
    const nextOnWaitlist = await trx('activity_participants')
      .where({ activity_id: activityId, status: 'WAITLISTED' })
      .orderBy('created_at', 'asc')
      .limit(availableSlots);

    for (const p of nextOnWaitlist) {
      logger.info(
        `Waitlist: Automatically promoting user ${p.user_id} for activity ${activityId} to PROMOTION_PENDING`,
      );

      await trx('activity_participants').where({ id: p.id }).update({
        status: 'PROMOTION_PENDING',
        updated_at: new Date(),
      });

      await notificationService.createNotification(
        {
          recipient_id: p.user_id,
          activity_id: activity.id,
          type: NotificationType.SYSTEM_ALERT, // Using system alert for visibility
          title: 'You are off the waitlist! ⏳',
          body: `A slot opened up for "${activity.title}". You have 15 minutes to accept before it goes to the next person.`,
        },
        trx,
      );
    }

    if (nextOnWaitlist.length > 0) {
      await capacityService.updateActivityCounters(activityId, trx);
    }
  });
};

export const expireGhostedRequests = async () => {
  const { transitionStatus } = await import('./participation.service.js');

  // Find all PENDING requests older than 24 hours
  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const ghostedRequests = await db('activity_participants')
    .where({ status: 'PENDING' })
    .where('created_at', '<', twentyFourHoursAgo)
    .select('id');

  for (const req of ghostedRequests) {
    try {
      logger.info(`Auto-expiring ghosted join request ${req.id}`);
      await transitionStatus(req.id, 'EXPIRED', 'SYSTEM');
    } catch (e) {
      logger.error(`Failed to expire join request ${req.id}:`, e);
    }
  }

  // Find all PROMOTION_PENDING requests older than 15 minutes
  const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);

  const ghostedPromotions = await db('activity_participants')
    .where({ status: 'PROMOTION_PENDING' })
    .where('updated_at', '<', fifteenMinutesAgo)
    .select('id');

  for (const promo of ghostedPromotions) {
    try {
      logger.info(`Auto-expiring ghosted waitlist promotion ${promo.id}`);
      await transitionStatus(promo.id, 'EXPIRED', 'SYSTEM');
    } catch (e) {
      logger.error(`Failed to expire waitlist promotion ${promo.id}:`, e);
    }
  }
};
