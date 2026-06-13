import db from '../../database/knex.js';
import * as participationRepository from './participation.repository.js';
import * as capacityService from './participation.capacity.service.js';
import * as attendanceService from '../attendance/attendance.service.js';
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
      logger.info(`Waitlist: Automatically promoting user ${p.user_id} for activity ${activityId}`);
      
      await trx('activity_participants')
        .where({ id: p.id })
        .update({ 
          status: 'APPROVED',
          responded_at: new Date(),
          updated_at: new Date()
        });

      await attendanceService.createInitialRecord(activityId, p.user_id);
    }

    if (nextOnWaitlist.length > 0) {
      await capacityService.updateActivityCounters(activityId, trx);
    }
  });
};
