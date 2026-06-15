import db from '../../database/knex.js';

export enum UrgentEventType {
  VIEW = 'VIEW',
  JOIN_REQUEST = 'JOIN_REQUEST',
  JOIN_SUCCESS = 'JOIN_SUCCESS',
}

export const trackUrgentEvent = async (
  activityId: string,
  eventType: UrgentEventType,
  userId?: string,
) => {
  try {
    const activity = await db('activities').where({ id: activityId }).select('is_urgent').first();
    if (!activity || !activity.is_urgent) return;

    await db('activity_urgent_analytics').insert({
      activity_id: activityId,
      user_id: userId || null,
      event_type: eventType,
    });
  } catch (error) {
    console.error('Failed to track urgent event:', error);
  }
};

export const getUrgentStats = async (activityId: string) => {
  const stats = await db('activity_urgent_analytics')
    .where({ activity_id: activityId })
    .groupBy('event_type')
    .select('event_type')
    .count('id as count');

  return stats;
};
