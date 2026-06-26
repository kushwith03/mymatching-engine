import db from '../../../database/knex.js';
import {
  Participation,
  ParticipationStatus,
  PARTICIPATION_VALID_TRANSITIONS,
} from '../participation.types.js';
import * as participationRepository from '../participation.repository.js';
import * as capacityService from '../participation.capacity.service.js';
import * as activityService from '../../activity/activity.service.js';
import * as attendanceService from '../../attendance/attendance.service.js';
import * as trustOutcomeService from '../../trust/trust.outcome.service.js';
import { trustQueue } from '../../../workers/trust.worker.js';
import * as notificationService from '../../notification/notification.service.js';
import { NotificationType } from '../../notification/notification.types.js';
import * as activityAnalyticsService from '../../activity/activity.analytics.service.js';
import * as messageRepository from '../../activity/message.repository.js';

export const transitionStatus = async (
  id: string,
  newStatus: ParticipationStatus,
  actorId: string,
): Promise<Participation | null> => {
  return await db.transaction(async (trx) => {
    const p = await participationRepository.findById(id, trx);
    if (!p) throw new Error('Not found');

    const activity = await trx('activities').where({ id: p.activity_id }).first();
    if (!activity) throw new Error('Activity not found');

    // Auth & Permission checks
    if (actorId !== 'SYSTEM') {
      if (activity.host_id !== actorId && p.user_id !== actorId) throw new Error('Unauthorized');
      if (
        ['APPROVED', 'REJECTED', 'WAITLISTED'].includes(newStatus) &&
        activity.host_id !== actorId
      ) {
        if (newStatus === 'APPROVED' && p.status === 'PROMOTION_PENDING' && p.user_id === actorId) {
          // Allow participant to accept waitlist promotion
        } else {
          throw new Error('Host only');
        }
      }
      if (newStatus === 'CANCELLED' && p.user_id !== actorId) throw new Error('Participant only');
    }

    const allowed = PARTICIPATION_VALID_TRANSITIONS[p.status as ParticipationStatus];
    if (!allowed.includes(newStatus)) throw new Error('Invalid transition');

    if (newStatus === 'APPROVED') {
      const isRoomAvailable = await capacityService.checkCapacity(activity, trx);
      if (!isRoomAvailable) throw new Error('Full');
    }

    const updated = await participationRepository.update(
      id,
      {
        status: newStatus,
        responded_at: ['APPROVED', 'REJECTED'].includes(newStatus) ? new Date() : p.responded_at,
      },
      trx,
    );

    await capacityService.updateActivityCounters(activity.id, trx);
    await activityService.evaluateCapacityAndTransition(activity.id, trx);

    if (newStatus === 'APPROVED') {
      await attendanceService.createInitialRecord(activity.id, p.user_id);

      // --- CHAT MEMBERSHIP ---
      const roomId = await messageRepository.getOrCreateRoom('ACTIVITY', activity.id);
      await trx('chat_members')
        .insert({ room_id: roomId, user_id: p.user_id })
        .onConflict(['room_id', 'user_id'])
        .ignore();

      // --- ANALYTICS ---
      await activityAnalyticsService.trackUrgentEvent(
        activity.id,
        activityAnalyticsService.UrgentEventType.JOIN_SUCCESS,
        p.user_id,
      );

      await notificationService.createNotification(
        {
          recipient_id: p.user_id,
          actor_id: activity.host_id,
          activity_id: activity.id,
          type: NotificationType.JOIN_APPROVED,
          title: 'Request Approved!',
          body: `You've been approved for "\${activity.title}". See you there!`,
        },
        trx,
      );
    }

    if (newStatus === 'REJECTED') {
      // --- REVOKE CHAT MEMBERSHIP ---
      const room = await trx('chat_rooms')
        .where({ type: 'ACTIVITY', reference_id: activity.id })
        .first();
      if (room) {
        await trx('chat_members').where({ room_id: room.id, user_id: p.user_id }).del();
      }

      await notificationService.createNotification(
        {
          recipient_id: p.user_id,
          actor_id: activity.host_id,
          activity_id: activity.id,
          type: NotificationType.JOIN_REJECTED,
          title: 'Request Declined',
          body: `Your request to join "\${activity.title}" was not accepted this time.`,
        },
        trx,
      );
    }

    if (newStatus === 'CANCELLED') {
      // --- REVOKE CHAT MEMBERSHIP ---
      const room = await trx('chat_rooms')
        .where({ type: 'ACTIVITY', reference_id: activity.id })
        .first();
      if (room) {
        await trx('chat_members').where({ room_id: room.id, user_id: p.user_id }).del();
      }

      if (p.status === 'APPROVED') {
        await trustOutcomeService.handleCancellation(activity.id, p.user_id, trx);
        // Trigger waitlist promotion when a slot opens
        await trustQueue.add('process-waitlist-promotions', { activityId: activity.id });
      } else if (p.status === 'PROMOTION_PENDING') {
        // Just trigger waitlist promotion for the next person
        await trustQueue.add('process-waitlist-promotions', { activityId: activity.id });
      }

      // --- WAITLIST INTEGRATION (Requirement 6) ---
      // If cancellation happens within 4h of start and no waitlist exists, auto-trigger urgency
      const waitlistCount = await participationRepository.countByStatus(
        activity.id,
        'WAITLISTED',
        trx,
      );
      const hoursUntilStart =
        (new Date(activity.start_time).getTime() - Date.now()) / (1000 * 60 * 60);

      if (waitlistCount === 0 && hoursUntilStart > 0 && hoursUntilStart <= 4) {
        const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);
        if (!activity.last_urgent_at || new Date(activity.last_urgent_at) < twelveHoursAgo) {
          await trx('activities')
            .where({ id: activity.id })
            .update({
              is_urgent: true,
              urgent_at: new Date(),
              last_urgent_at: new Date(),
              urgent_toggle_count: trx.raw('urgent_toggle_count + 1'),
            });
        }
      }
    }

    if (newStatus === 'EXPIRED') {
      if (p.status === 'PENDING') {
        await trustOutcomeService.handleHostGhosting(activity.host_id, activity.id, trx);
      } else if (p.status === 'PROMOTION_PENDING') {
        // Trigger waitlist promotion for the next person
        await trustQueue.add('process-waitlist-promotions', { activityId: activity.id });
      }

      await notificationService.createNotification(
        {
          recipient_id: p.user_id,
          actor_id: activity.host_id,
          activity_id: activity.id,
          type: NotificationType.SYSTEM_ALERT,
          title: p.status === 'PROMOTION_PENDING' ? 'Waitlist Offer Expired' : 'Request Expired',
          body:
            p.status === 'PROMOTION_PENDING'
              ? `Your 15-minute window to accept the waitlist promotion for "\${activity.title}" has expired.`
              : `Your request to join "\${activity.title}" has expired as the host did not respond in time.`,
        },
        trx,
      );
    }

    if (['APPROVED', 'REJECTED', 'CANCELLED', 'EXPIRED'].includes(newStatus)) {
      // --- VETTING CHAT CLEANUP ---
      const vettingRoom = await trx('chat_rooms')
        .where({ type: 'VETTING', reference_id: p.id })
        .first();
      if (vettingRoom) {
        await trx('chat_rooms').where({ id: vettingRoom.id }).del();
      }
    }

    return updated;
  });
};
