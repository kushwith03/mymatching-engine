import * as activityRepository from './activity.repository.js';
import * as activityQueryService from './activity.query.service.js';
import * as activityStateService from './activity.state.service.js';
import * as activityAutomationService from './activity.automation.service.js';
import * as activityReminderService from './activity.reminder.service.js';
import { Activity, ActivityStatus } from './activity.types.js';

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
  const activity = await activityRepository.update(id, data, hostId);
  
  // If start_time changed, reschedule reminders
  if (activity && data.start_time) {
    await activityReminderService.scheduleActivityReminders(activity.id, new Date(data.start_time));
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
