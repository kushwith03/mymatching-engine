import db from '../../database/knex.js';
import logger from '../../utils/logger.js';
import * as activityService from './activity.service.js';

export const processRecurringActivities = async () => {
  try {
    // Find activities that:
    // 1. Have a recurrence pattern
    // 2. Start time is in the past (they happened)
    // 3. Haven't been duplicated for the next period yet (we can check if an activity with same host, title, and future start time exists)

    // Instead of doing it after they happen, let's just duplicate them 4 weeks in advance.
    // We look for activities that have recurrence_pattern and start_time < 4 weeks from now
    // and we ensure we have instances created up to 4 weeks.

    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + 28); // 4 weeks

    const activities = await db('activities')
      .whereNotNull('recurrence_pattern')
      .where('start_time', '<', targetDate)
      .whereNull('deleted_at');

    for (const activity of activities) {
      let nextStartTime = new Date(activity.start_time);
      let nextEndTime = new Date(activity.end_time);

      if (activity.recurrence_pattern === 'WEEKLY') {
        nextStartTime.setDate(nextStartTime.getDate() + 7);
        nextEndTime.setDate(nextEndTime.getDate() + 7);
      } else if (activity.recurrence_pattern === 'MONTHLY') {
        nextStartTime.setMonth(nextStartTime.getMonth() + 1);
        nextEndTime.setMonth(nextEndTime.getMonth() + 1);
      } else {
        continue;
      }

      // Check if this future instance already exists
      const existing = await db('activities')
        .where({
          host_id: activity.host_id,
          title: activity.title,
        })
        .where('start_time', '=', nextStartTime)
        .first();

      if (!existing && nextStartTime.getTime() <= targetDate.getTime()) {
        logger.info(`Auto-creating recurring activity for ${activity.title}`);

        const [locationPoint] = await db
          .raw(
            `SELECT ST_X(location_point::geometry) as longitude, ST_Y(location_point::geometry) as latitude FROM activities WHERE id = ?`,
            [activity.id],
          )
          .then((res) => res.rows);

        await activityService.create({
          title: activity.title,
          description: activity.description,
          category: activity.category,
          venue_name: activity.venue_name,
          venue_locality: activity.venue_locality,
          latitude: locationPoint.latitude,
          longitude: locationPoint.longitude,
          start_time: nextStartTime,
          end_time: nextEndTime,
          max_participants: activity.max_participants,
          min_reliability_score: activity.min_reliability_score,
          require_identity_tier: activity.require_identity_tier,
          group_id: activity.group_id,
          min_trust_score: activity.min_trust_score,
          recurrence_pattern: activity.recurrence_pattern,
          host_id: activity.host_id,
        });
      }
    }
  } catch (error) {
    logger.error('Failed to process recurring activities', error);
  }
};
