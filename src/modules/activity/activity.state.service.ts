import { ActivityStatus, VALID_TRANSITIONS, Activity } from './activity.types.js';
import * as activityRepository from './activity.repository.js';
import { trustQueue } from '../../workers/trust.worker.js';
import * as notificationService from '../notification/notification.service.js';
import { NotificationType } from '../notification/notification.types.js';
import db from '../../database/knex.js';

export const transitionStatus = async (
  id: string,
  newStatus: ActivityStatus,
  hostId?: string,
): Promise<Activity | null> => {
  const activity = await activityRepository.findById(id);
  if (!activity) return null;

  if (hostId && activity.host_id !== hostId) {
    throw new Error('Unauthorized');
  }

  const allowed = VALID_TRANSITIONS[activity.status];
  if (!allowed.includes(newStatus)) {
    throw new Error(`Invalid status transition from ${activity.status} to ${newStatus}`);
  }

  const updated = await activityRepository.update(id, { status: newStatus }, hostId);

  if (newStatus === 'COMPLETED') {
    try {
      await trustQueue.add('process-activity-outcomes', { activityId: id });
    } catch (e) {
      console.warn('Queue Error: Could not trigger trust processing (Redis down)');
    }
  } else if (newStatus === 'CANCELLED') {
    const participants = await db('activity_participants')
      .where({ activity_id: id, status: 'APPROVED' })
      .select('user_id');

    for (const p of participants) {
      await notificationService.createNotification({
        recipient_id: p.user_id,
        actor_id: hostId || null,
        activity_id: id,
        type: NotificationType.ACTIVITY_CANCELLED,
        title: 'Activity Cancelled',
        body: `The activity "${activity.title}" has been cancelled.`,
      });
    }
  }

  return updated;
};
