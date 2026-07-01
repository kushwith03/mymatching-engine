import { ActivityStatus, VALID_TRANSITIONS, Activity } from './activity.types.js';
import * as activityRepository from './activity.repository.js';
import * as participationRepository from '../participation/participation.repository.js';
import { trustQueue } from '../../workers/trust.worker.js';
import * as notificationService from '../notification/notification.service.js';
import { NotificationType } from '../notification/notification.types.js';
import db from '../../database/knex.js';

export class ActivityStateMachine {
  static async transition(
    id: string,
    newStatus: ActivityStatus,
    hostId?: string,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    trx?: any,
  ): Promise<Activity | null> {
    const connection = trx || db;
    const activity = await activityRepository.findById(id, false, connection);
    if (!activity) return null;

    if (hostId && activity.host_id !== hostId) {
      throw new Error('Unauthorized: Only the host can transition this activity status');
    }

    const allowedTransitions = VALID_TRANSITIONS[activity.status];
    if (!allowedTransitions || !allowedTransitions.includes(newStatus)) {
      throw new Error(`Invalid status transition from ${activity.status} to ${newStatus}`);
    }

    const updated = await activityRepository.update(id, { status: newStatus }, hostId, connection);
    if (!updated) return null;

    if (newStatus === 'COMPLETED') {
      try {
        await trustQueue.add('process-activity-outcomes', { activityId: id });
        // Archive the chat room
        await connection('chat_rooms')
          .where({ type: 'ACTIVITY', reference_id: id })
          .update({ status: 'ARCHIVED', updated_at: connection.fn.now() });
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (e) {
        console.warn('Queue Error: Could not trigger trust processing (Redis down)');
      }
    } else if (newStatus === 'CANCELLED') {
      // Archive the chat room
      await connection('chat_rooms')
        .where({ type: 'ACTIVITY', reference_id: id })
        .update({ status: 'ARCHIVED', updated_at: connection.fn.now() });

      const participants = await connection('activity_participants')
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
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  static async evaluateCapacityAndTransition(id: string, trx?: any): Promise<Activity | null> {
    const connection = trx || db;
    const activity = await connection('activities').where({ id }).first();
    if (!activity) return null;

    if (
      activity.status !== 'OPEN' &&
      activity.status !== 'PUBLISHED' &&
      activity.status !== 'FULL'
    ) {
      return activity;
    }

    const approvedCount = await participationRepository.countByStatus(id, 'APPROVED', connection);

    if (
      (activity.status === 'OPEN' || activity.status === 'PUBLISHED') &&
      approvedCount >= activity.max_participants
    ) {
      return await this.transition(id, 'FULL', undefined, connection);
    } else if (activity.status === 'FULL' && approvedCount < activity.max_participants) {
      return await this.transition(id, 'PUBLISHED', undefined, connection);
    }

    return activity;
  }
}

export const transitionStatus = async (
  id: string,
  newStatus: ActivityStatus,
  hostId?: string,
): Promise<Activity | null> => {
  return await ActivityStateMachine.transition(id, newStatus, hostId);
};
