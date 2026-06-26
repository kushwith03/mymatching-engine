import db from '../../../database/knex.js';
import {
  Participation,
  ParticipationStatus,
} from '../participation.types.js';
import * as participationRepository from '../participation.repository.js';
import * as capacityService from '../participation.capacity.service.js';
import * as activityService from '../../activity/activity.service.js';
import * as restrictionService from '../../trust/trust.restriction.service.js';
import * as notificationService from '../../notification/notification.service.js';
import { NotificationType } from '../../notification/notification.types.js';
import * as activityAnalyticsService from '../../activity/activity.analytics.service.js';
import * as messageRepository from '../../activity/message.repository.js';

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
    throw new Error(`Account Restricted: \${restrictions[0].reason}`);
  }

  return await db.transaction(async (trx) => {
    const activity = await activityService.findById(data.activity_id);
    if (!activity) throw new Error('Activity not found');
    if (activity.host_id === data.user_id) throw new Error('Hosts cannot join own activities');

    if (['CANCELLED', 'COMPLETED'].includes(activity.status)) {
      throw new Error(`Cannot join \${activity.status.toLowerCase()} activity`);
    }

    // --- ENFORCE HOST REQUIREMENTS ---
    const userScore = parseFloat(user.reliability_score || '5.0');
    if (activity.min_reliability_score > 0 && userScore < activity.min_reliability_score) {
      throw new Error(
        `Minimum Reliability Score of \${activity.min_reliability_score} is required.`,
      );
    }

    if (activity.min_trust_score !== null && activity.min_trust_score !== undefined) {
      const userTrustScore = (userScore / 5) * 100;
      if (userTrustScore < activity.min_trust_score) {
        throw new Error(`Minimum Trust Score of \${activity.min_trust_score} is required.`);
      }
    }

    if (activity.require_identity_tier > 0 && user.identity_tier < activity.require_identity_tier) {
      const tierLabel = activity.require_identity_tier === 2 ? 'Government ID' : 'Phone';
      throw new Error(`\${tierLabel} verification is required for this activity.`);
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
        body: `\${participant.display_name || 'A user'} wants to join "\${activity.title}".`,
        metadata: { participation_id: participation.id },
      },
      trx,
    );

    return participation;
  });
};
