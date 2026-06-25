import db from '../../database/knex.js';
import {
  Participation,
  ParticipationStatus,
  PARTICIPATION_VALID_TRANSITIONS,
} from './participation.types.js';
import * as participationRepository from './participation.repository.js';
import * as capacityService from './participation.capacity.service.js';
import * as activityService from '../activity/activity.service.js';
import * as attendanceService from '../attendance/attendance.service.js';
import * as trustOutcomeService from '../trust/trust.outcome.service.js';
import * as restrictionService from '../trust/trust.restriction.service.js';
import { trustQueue } from '../../workers/trust.worker.js';
import * as notificationService from '../notification/notification.service.js';
import { NotificationType } from '../notification/notification.types.js';
import * as activityAnalyticsService from '../activity/activity.analytics.service.js';
import * as messageRepository from '../activity/message.repository.js';

export interface JoinRequestDTO {
  activity_id: string;
  user_id: string;
  message?: string;
}

export const createJoinRequest = async (data: JoinRequestDTO): Promise<Participation> => {
  const user = await db('users').where({ id: data.user_id }).first();
  if (!user) throw new Error('User not found');

  // Identity Tier 0 (Google Verified) is now allowed to join activities.
  // Restrictions are handled dynamically via activity requirements (require_identity_tier)
  // and the reliability score system.

  const restrictions = await restrictionService.getActiveRestrictions(data.user_id);
  if (restrictions.length > 0) {
    throw new Error(`Account Restricted: ${restrictions[0].reason}`);
  }

  return await db.transaction(async (trx) => {
    const activity = await activityService.findById(data.activity_id);
    if (!activity) throw new Error('Activity not found');
    if (activity.host_id === data.user_id) throw new Error('Hosts cannot join own activities');

    if (['CANCELLED', 'COMPLETED'].includes(activity.status)) {
      throw new Error(`Cannot join ${activity.status.toLowerCase()} activity`);
    }

    // --- ENFORCE HOST REQUIREMENTS ---
    const userScore = parseFloat(user.reliability_score || '5.0');
    if (activity.min_reliability_score > 0 && userScore < activity.min_reliability_score) {
      throw new Error(
        `Minimum Reliability Score of ${activity.min_reliability_score} is required.`,
      );
    }

    if (activity.min_trust_score !== null && activity.min_trust_score !== undefined) {
      const userTrustScore = (userScore / 5) * 100;
      if (userTrustScore < activity.min_trust_score) {
        throw new Error(`Minimum Trust Score of ${activity.min_trust_score} is required.`);
      }
    }

    if (activity.require_identity_tier > 0 && user.identity_tier < activity.require_identity_tier) {
      const tierLabel = activity.require_identity_tier === 2 ? 'Government ID' : 'Phone';
      throw new Error(`${tierLabel} verification is required for this activity.`);
    }
    // ---------------------------------

    const existing = await participationRepository.findByActivityAndUser(
      data.activity_id,
      data.user_id,
      trx,
    );
    if (existing && !['CANCELLED', 'REJECTED'].includes(existing.status)) {
      throw new Error('Already requested');
    }

    const isRoomAvailable = await capacityService.checkCapacity(activity, trx);
    const status: ParticipationStatus = isRoomAvailable ? 'PENDING' : 'WAITLISTED';

    const participation = await participationRepository.create(
      {
        ...data,
        status,
      },
      trx,
    );

    await capacityService.updateActivityCounters(activity.id, trx);
    await activityService.evaluateCapacityAndTransition(activity.id, trx);

    // --- VETTING CHAT GENERATION ---
    if (status === 'PENDING') {
      const roomId = await messageRepository.getOrCreateRoom('VETTING', participation.id);
      await trx('chat_members')
        .insert([
          { room_id: roomId, user_id: data.user_id },
          { room_id: roomId, user_id: activity.host_id },
        ])
        .onConflict(['room_id', 'user_id'])
        .ignore();
    }

    // --- ANALYTICS ---
    await activityAnalyticsService.trackUrgentEvent(
      activity.id,
      activityAnalyticsService.UrgentEventType.JOIN_REQUEST,
      data.user_id,
    );

    // Trigger notification to host
    const participant = await trx('users').where({ id: data.user_id }).first();
    await notificationService.createNotification(
      {
        recipient_id: activity.host_id,
        actor_id: data.user_id,
        activity_id: activity.id,
        type: NotificationType.JOIN_REQUEST,
        title: 'New Join Request',
        body: `${participant.display_name || 'A user'} wants to join "${activity.title}".`,
        metadata: { participation_id: participation.id },
      },
      trx,
    );

    return participation;
  });
};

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
          body: `You've been approved for "${activity.title}". See you there!`,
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
          body: `Your request to join "${activity.title}" was not accepted this time.`,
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
              ? `Your 15-minute window to accept the waitlist promotion for "${activity.title}" has expired.`
              : `Your request to join "${activity.title}" has expired as the host did not respond in time.`,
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

export const findByActivityAndUser = async (aId: string, uId: string) =>
  participationRepository.findByActivityAndUser(aId, uId);
export const listByActivity = async (id: string) => participationRepository.listByActivity(id);
