import * as activityRepository from './activity.repository.js';
import * as activityQueryService from './activity.query.service.js';
import * as activityStateService from './activity.state.service.js';
import * as activityAutomationService from './activity.automation.service.js';
import * as activityReminderService from './activity.reminder.service.js';
import * as notificationService from '../notification/notification.service.js';
import { NotificationType } from '../notification/notification.types.js';
import { Activity, ActivityStatus } from './activity.types.js';
import db from '../../database/knex.js';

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
}

export const create = async (data: CreateActivityDTO): Promise<Activity> => {
  const user = await db('users').where({ id: data.host_id }).first();
  if (!user || user.identity_tier < 2) {
    throw new Error('GOV_ID_REQUIRED_TO_HOST');
  }

  const activity = await activityRepository.create({
    ...data,
    status: 'OPEN',
  });

  // Proactive: Schedule reminders for the first time
  await activityReminderService.scheduleActivityReminders(activity.id, new Date(data.start_time));

  // Fetch the full activity with host details for the response
  const fullActivity = await findById(activity.id);
  if (!fullActivity) throw new Error('Failed to retrieve created activity');
  
  return fullActivity;
};

export const findById = async (id: string, blurLocation = false): Promise<Activity | null> => {
  return await activityRepository.findById(id, blurLocation);
};

export const update = async (id: string, data: Partial<Activity>, hostId?: string): Promise<Activity | null> => {
  const oldActivity = await activityRepository.findById(id);
  if (!oldActivity) return null;

  const activity = await activityRepository.update(id, data, hostId);
  if (!activity) return null;
  
  const isTimeChanged = data.start_time && new Date(data.start_time).getTime() !== new Date(oldActivity.start_time).getTime();
  const isLocationChanged = data.venue_name && data.venue_name !== oldActivity.venue_name;

  if (isTimeChanged || isLocationChanged) {
    // 1. Reschedule reminders
    await activityReminderService.scheduleActivityReminders(activity.id, new Date(activity.start_time));

    // 2. Notify all approved participants
    const participants = await db('participations')
      .where({ activity_id: id, status: 'APPROVED' })
      .select('user_id');

    const notificationTasks = participants.map(p => 
      notificationService.createNotification({
        recipient_id: p.user_id,
        type: NotificationType.COORDINATION_UPDATE,
        title: 'Activity Rescheduled',
        body: `"${activity.title}" has been updated by the host. Please review the new details.`,
        activity_id: id,
        metadata: {
          previous_start_time: oldActivity.start_time,
          new_start_time: activity.start_time
        }
      })
    );

    await Promise.all(notificationTasks);
  }

  return activity;
};

export const transitionStatus = async (id: string, newStatus: ActivityStatus, hostId?: string): Promise<Activity | null> => {
  return await activityStateService.transitionStatus(id, newStatus, hostId);
};

export const softDelete = async (id: string, hostId?: string): Promise<void> => {
  await activityRepository.softDelete(id, hostId);
};

export const processAutoCompletion = async () => {
  await activityAutomationService.processAutoCompletion();
};

export const listMarketplace = async (filters: any) => {
  return await activityQueryService.listMarketplace(filters);
};
