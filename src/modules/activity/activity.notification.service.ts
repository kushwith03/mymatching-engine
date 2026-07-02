import db from '../../database/knex.js';
import * as notificationService from '../notification/notification.service.js';
import { NotificationType } from '../notification/notification.types.js';
import { Activity } from './activity.types.js';

export const broadcastUrgencyNotification = async (activity: Activity) => {
  const nearbyUsers = await db('users')
    .join('demand_signals', 'users.id', '=', 'demand_signals.user_id')
    .where('users.identity_tier', '>=', 0)
    .where('users.reliability_score', '>=', 4.5)
    .whereNot('users.id', activity.host_id)
    .whereRaw(
      `ST_DWithin(demand_signals.location, (SELECT location_point FROM activities WHERE id = ?), demand_signals.radius_km * 1000)`,
      [activity.id],
    )
    .select('users.id')
    .distinct();

  const categoryName = activity.sub_category || activity.category;
  const capitalizedCategory =
    categoryName.charAt(0).toUpperCase() + categoryName.slice(1).toLowerCase();

  for (const user of nearbyUsers) {
    await notificationService.createNotification({
      recipient_id: user.id,
      type: NotificationType.ACTIVITY_REMINDER, // Re-using type for now
      title: `Urgent ${capitalizedCategory} Activity Nearby!`,
      body: `"${activity.title}" needs players now! It starts in ${Math.round((new Date(activity.start_time).getTime() - Date.now()) / 60000)} minutes.`,
      activity_id: activity.id,
    });
  }
};

export const broadcastNewActivityNotification = async (activity: Activity) => {
  const nearbyUsers = await db('users')
    .join('demand_signals', 'users.id', '=', 'demand_signals.user_id')
    .where('users.identity_tier', '>=', 0)
    .whereNot('users.id', activity.host_id)
    .whereRaw(
      `ST_DWithin(demand_signals.location, (SELECT location_point FROM activities WHERE id = ?), demand_signals.radius_km * 1000)`,
      [activity.id],
    )
    .select('users.id')
    .distinct();

  const categoryName = activity.sub_category || activity.category;
  const capitalizedCategory =
    categoryName.charAt(0).toUpperCase() + categoryName.slice(1).toLowerCase();

  for (const user of nearbyUsers) {
    await notificationService.createNotification({
      recipient_id: user.id,
      type: NotificationType.NEW_ACTIVITY_CREATED,
      title: `New ${capitalizedCategory} Activity Nearby`,
      body: `"${activity.title}" was just created by ${activity.host_display_name || 'someone'}. Check it out!`,
      activity_id: activity.id,
    });
  }
};
