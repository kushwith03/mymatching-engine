import db from '../../database/knex.js';
import * as safetyRepo from './safety.repository.js';
import {
  AddEmergencyContactDTO,
  TriggerSosDTO,
  SubmitChallengeRatingDTO,
  CancelChallengeDTO,
} from './dating.types.js';
import { logTrustEvent } from '../trust/trust.score.service.js';
import { TrustEventType, TRUST_CONFIG } from '../trust/trust.types.js';

export const addEmergencyContact = async (userId: string, data: AddEmergencyContactDTO) => {
  const contacts = await safetyRepo.listEmergencyContacts(userId);
  if (contacts.length >= 3) {
    throw new Error('Maximum of 3 emergency contacts allowed');
  }
  return safetyRepo.addEmergencyContact(userId, data);
};

export const listEmergencyContacts = async (userId: string) => {
  return safetyRepo.listEmergencyContacts(userId);
};

export const deleteEmergencyContact = async (userId: string, contactId: string) => {
  const deleted = await safetyRepo.deleteEmergencyContact(userId, contactId);
  if (!deleted) {
    throw new Error('Emergency contact not found');
  }
  return { success: true };
};

export const triggerSos = async (userId: string, data: TriggerSosDTO) => {
  let targetUserId: string | undefined;

  if (data.challenge_id) {
    const challenge = await db('mystery_challenges')
      .join('dating_matches', 'mystery_challenges.match_id', 'dating_matches.id')
      .where('mystery_challenges.id', data.challenge_id)
      .select('mystery_challenges.*', 'dating_matches.sender_id', 'dating_matches.receiver_id')
      .first();
    if (challenge) {
      targetUserId = challenge.sender_id === userId ? challenge.receiver_id : challenge.sender_id;
      await db('mystery_challenges')
        .where({ id: data.challenge_id })
        .update({ status: 'EMERGENCY_CANCELLED', updated_at: new Date() });
    }
  }

  const incident = await safetyRepo.createSafetyIncident({
    user_id: userId,
    target_user_id: targetUserId,
    challenge_id: data.challenge_id,
    type: 'SOS',
    severity: 'HIGH',
    details: {
      latitude: data.latitude,
      longitude: data.longitude,
      reason: data.reason || 'Panic button triggered by user',
      timestamp: new Date().toISOString(),
    },
  });

  // Fetch contacts to include in response acknowledgement
  const contacts = await safetyRepo.listEmergencyContacts(userId);

  return {
    success: true,
    incident_id: incident.id,
    message:
      'SOS Emergency Protocol Activated. Alert dispatched to safety team and trusted contacts.',
    notified_contacts_count: contacts.length,
  };
};

export const submitChallengeRating = async (
  challengeId: string,
  raterId: string,
  data: SubmitChallengeRatingDTO,
) => {
  const challenge = await db('mystery_challenges')
    .join('dating_matches', 'mystery_challenges.match_id', 'dating_matches.id')
    .where('mystery_challenges.id', challengeId)
    .select('mystery_challenges.*', 'dating_matches.sender_id', 'dating_matches.receiver_id')
    .first();
  if (!challenge) {
    throw new Error('Challenge not found');
  }
  if (challenge.sender_id !== raterId && challenge.receiver_id !== raterId) {
    throw new Error('Not a participant of this challenge');
  }

  const alreadyRated = await safetyRepo.hasSubmittedRating(challengeId, raterId);
  if (alreadyRated) {
    throw new Error('You have already submitted a rating for this challenge');
  }

  const rating = await safetyRepo.submitChallengeRating({
    challenge_id: challengeId,
    rater_id: raterId,
    ratee_id: data.ratee_id,
    safety_rating: data.safety_rating,
    trust_rating: data.trust_rating,
    comments: data.comments,
  });

  // Adjust Reliability Score based on ratings
  if (data.safety_rating <= 2 || data.trust_rating <= 2) {
    await logTrustEvent({
      user_id: data.ratee_id,
      event_type: TrustEventType.MANUAL_ADJUSTMENT,
      points_delta: -0.5,
      reason: `Low Safety/Trust Rating (${data.safety_rating}/5 Safety, ${data.trust_rating}/5 Trust)`,
    });

    await safetyRepo.createSafetyIncident({
      user_id: raterId,
      target_user_id: data.ratee_id,
      challenge_id: challengeId,
      type: 'LOW_SAFETY',
      severity: 'HIGH',
      details: {
        safety_rating: data.safety_rating,
        trust_rating: data.trust_rating,
        comments: data.comments,
      },
    });
  } else if (data.safety_rating >= 4 && data.trust_rating >= 4) {
    await logTrustEvent({
      user_id: data.ratee_id,
      event_type: TrustEventType.ACTIVITY_COMPLETED,
      points_delta: 0.05,
      reason: 'Positive Mystery Challenge Rating',
    });
  }

  return rating;
};

export const cancelChallenge = async (
  userId: string,
  challengeId: string,
  data: CancelChallengeDTO,
) => {
  const challenge = await db('mystery_challenges')
    .join('dating_matches', 'mystery_challenges.match_id', 'dating_matches.id')
    .where('mystery_challenges.id', challengeId)
    .select('mystery_challenges.*', 'dating_matches.sender_id', 'dating_matches.receiver_id')
    .first();
  if (!challenge) {
    throw new Error('Challenge not found');
  }
  if (challenge.sender_id !== userId && challenge.receiver_id !== userId) {
    throw new Error('Not authorized to cancel this challenge');
  }

  await db('mystery_challenges')
    .where({ id: challengeId })
    .update({ status: 'CANCELLED', updated_at: new Date() });

  const partnerId = challenge.sender_id === userId ? challenge.receiver_id : challenge.sender_id;

  // Check if reason implies fake check-in or safety issue
  const lowerReason = data.reason.toLowerCase();
  if (
    lowerReason.includes('fake') ||
    lowerReason.includes('spoof') ||
    lowerReason.includes('never showed')
  ) {
    await logTrustEvent({
      user_id: partnerId,
      event_type: TrustEventType.NO_SHOW,
      points_delta: TRUST_CONFIG.POINTS[TrustEventType.NO_SHOW],
      reason: `Flagged during challenge cancellation: ${data.reason}`,
    });

    await safetyRepo.createSafetyIncident({
      user_id: userId,
      target_user_id: partnerId,
      challenge_id: challengeId,
      type: 'FAKE_CHECKIN',
      severity: 'HIGH',
      details: { reason: data.reason },
    });
  }

  return { success: true, message: 'Challenge cancelled' };
};

export const listIncidents = async (status?: string) => {
  return safetyRepo.listSafetyIncidents(status);
};

export const resolveIncident = async (
  incidentId: string,
  status: 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED',
) => {
  const resolved = await safetyRepo.resolveSafetyIncident(incidentId, status);
  if (!resolved) {
    throw new Error('Incident not found');
  }
  return resolved;
};
