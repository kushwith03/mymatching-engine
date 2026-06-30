import * as activityRepository from './activity.repository.js';
import * as activityQueryService from './activity.query.service.js';
import * as activityStateService from './activity.state.service.js';
import * as activityAutomationService from './activity.automation.service.js';
import * as activityReminderService from './activity.reminder.service.js';
import * as messageRepository from './message.repository.js';
import * as notificationService from '../notification/notification.service.js';
import { NotificationType } from '../notification/notification.types.js';
import { Activity, ActivityStatus } from './activity.types.js';
import db from '../../database/knex.js';
import crypto from 'crypto';

export interface CreateActivityDTO {
  host_id: string;
  title: string;
  description?: string;
  category: string;
  venue_name?: string;
  latitude: number;
  longitude: number;
  start_time: Date;
  end_time: Date;
  max_participants: number;
  group_id?: string | null;
  venue_locality?: string | null;
  min_reliability_score?: number;
  require_identity_tier?: number;
  min_trust_score?: number | null;
  recurrence_pattern?: string | null;
}

export const create = async (data: CreateActivityDTO): Promise<Activity> => {
  const user = await db('users').where({ id: data.host_id }).first();
  if (!user) {
    throw new Error('USER_NOT_FOUND');
  }

  if (user.identity_tier < 1) {
    throw new Error('You must verify your phone number (Tier 1) to host activities');
  }

  // Map legacy categories to SPORTS for older clients
  if (data.category === 'INDOOR' || data.category === 'OUTDOOR') {
    data.category = 'SPORTS';
  }

  const check_in_pin = crypto.randomInt(100000, 999999).toString();

  const activity = await activityRepository.create({
    ...data,
    status: 'PUBLISHED',
    check_in_pin,
  });

  // Ensure chat room exists and host is a member
  const roomId = await messageRepository.getOrCreateRoom('ACTIVITY', activity.id);
  await db('chat_members')
    .insert({ room_id: roomId, user_id: activity.host_id })
    .onConflict(['room_id', 'user_id'])
    .ignore();

  // Proactive: Schedule reminders for the first time
  await activityReminderService.scheduleActivityReminders(activity.id, new Date(data.start_time));

  const fullActivity = await findById(activity.id);
  if (!fullActivity) throw new Error('Failed to retrieve created activity');

  // Broadcast new activity notification
  broadcastNewActivityNotification(fullActivity).catch(console.error);

  return fullActivity;
};

export const findById = async (id: string, blurLocation = false): Promise<Activity | null> => {
  return await activityRepository.findById(id, blurLocation);
};

export const update = async (
  id: string,
  data: Partial<Activity>,
  hostId?: string,
): Promise<Activity | null> => {
  const oldActivity = await activityRepository.findById(id);
  if (!oldActivity) return null;

  // Map legacy categories to SPORTS for older clients
  if (data.category === 'INDOOR' || data.category === 'OUTDOOR') {
    data.category = 'SPORTS';
  }

  const activity = await activityRepository.update(id, data, hostId);
  if (!activity) return null;

  const isTimeChanged =
    data.start_time &&
    new Date(data.start_time).getTime() !== new Date(oldActivity.start_time).getTime();
  const isLocationChanged = data.venue_name && data.venue_name !== oldActivity.venue_name;

  if (isTimeChanged || isLocationChanged) {
    // 1. Reschedule reminders
    await activityReminderService.scheduleActivityReminders(
      activity.id,
      new Date(activity.start_time),
    );

    // 2. Notify all approved participants
    const participants = await db('activity_participants')
      .where({ activity_id: id, status: 'APPROVED' })
      .select('user_id');

    const notificationTasks = participants.map((p) =>
      notificationService.createNotification({
        recipient_id: p.user_id,
        type: NotificationType.COORDINATION_UPDATE,
        title: 'Activity Rescheduled',
        body: `"${activity.title}" has been updated by the host. Please review the new details.`,
        activity_id: id,
        metadata: {
          previous_start_time: oldActivity.start_time,
          new_start_time: activity.start_time,
        },
      }),
    );

    await Promise.all(notificationTasks);
  }

  return activity;
};

export const transitionStatus = async (
  id: string,
  newStatus: ActivityStatus,
  hostId?: string,
): Promise<Activity | null> => {
  return await activityStateService.transitionStatus(id, newStatus, hostId);
};

export const evaluateCapacityAndTransition = async (
  id: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  trx?: any,
): Promise<Activity | null> => {
  return await activityStateService.ActivityStateMachine.evaluateCapacityAndTransition(id, trx);
};

export const toggleUrgency = async (
  id: string,
  hostId: string,
  isUrgent: boolean,
): Promise<Activity | null> => {
  const activity = await activityRepository.findById(id);
  if (!activity) return null;
  if (activity.host_id !== hostId) throw new Error('NOT_AUTHORIZED');
  if (activity.status !== 'OPEN' && activity.status !== 'PUBLISHED' && activity.status !== 'FULL')
    throw new Error('INVALID_STATUS_FOR_URGENCY');

  if (isUrgent) {
    // Abuse Prevention: Cooldown (30 mins)
    if (
      activity.last_urgent_at &&
      Date.now() - new Date(activity.last_urgent_at).getTime() < 30 * 60 * 1000
    ) {
      throw new Error('URGENCY_COOLDOWN_ACTIVE');
    }
    // Abuse Prevention: Toggle limit (5 per activity)
    if (activity.urgent_toggle_count >= 5) {
      throw new Error('URGENCY_TOGGLE_LIMIT_EXCEEDED');
    }
  }

  const updated = await activityRepository.update(id, {
    is_urgent: isUrgent,
    urgent_at: isUrgent ? new Date() : null,
    last_urgent_at: isUrgent ? new Date() : activity.last_urgent_at,
    urgent_toggle_count: isUrgent ? activity.urgent_toggle_count + 1 : activity.urgent_toggle_count,
  });

  if (isUrgent && updated) {
    // 5. Broadcast Notifications
    await broadcastUrgencyNotification(updated);
  }

  return updated;
};

const broadcastUrgencyNotification = async (activity: Activity) => {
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

const broadcastNewActivityNotification = async (activity: Activity) => {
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

export const softDelete = async (id: string, hostId?: string): Promise<void> => {
  await activityRepository.softDelete(id, hostId);
};

export const processAutoCompletion = async () => {
  await activityAutomationService.processAutoCompletion();
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const listMarketplace = async (filters: any) => {
  return await activityQueryService.listMarketplace(filters);
};
