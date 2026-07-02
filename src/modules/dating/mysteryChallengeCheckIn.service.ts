import db from '../../database/knex.js';
import * as datingMatchRepository from './datingMatch.repository.js';
import { calculateDistanceInMeters } from '../../utils/geo.js';
import { MysteryChallenge, ChallengeStage } from './dating.types.js';

export const verifyStageCheckIn = async (
  challengeId: string,
  stageNumber: number,
  lat: number,
  lng: number,
): Promise<ChallengeStage> => {
  return db.transaction(async (trx) => {
    const stages = await datingMatchRepository.findStagesByChallengeId(challengeId, trx);
    const targetStage = stages.find((s) => s.stage_number === stageNumber);

    if (!targetStage) throw new Error('Stage not found');
    if (targetStage.status === 'COMPLETED') return targetStage;
    if (targetStage.status === 'LOCKED') throw new Error('Cannot check into a locked stage');

    const isWithinRadius = await datingMatchRepository.checkStageGeofence(
      targetStage.id,
      lat,
      lng,
      100,
      trx,
    );
    if (!isWithinRadius) {
      throw new Error('You are not within 100 meters of the secret checkpoint venue');
    }

    const completed = await datingMatchRepository.updateStageStatus(
      targetStage.id,
      'COMPLETED',
      new Date(),
      trx,
    );
    if (!completed) throw new Error('Failed to update stage status');

    // Transition reveal stage to 100% upon GPS check in at venue
    await trx('mystery_challenges')
      .where({ id: challengeId })
      .update({ reveal_stage: 'REVEAL_100' });

    // Unlock subsequent stage if available
    const nextStage = stages.find((s) => s.stage_number === stageNumber + 1);
    if (nextStage) {
      await datingMatchRepository.updateStageStatus(nextStage.id, 'UNLOCKED', null, trx);
      await trx('mystery_challenges')
        .where({ id: challengeId })
        .update({ current_stage: stageNumber + 1 });
    } else {
      // Final stage reached
      await trx('mystery_challenges').where({ id: challengeId }).update({ is_completed: true });
      await trx('dating_matches')
        .where({
          id: (await trx('mystery_challenges').where({ id: challengeId }).first()).match_id,
        })
        .update({ status: 'COMPLETED' });
    }

    return completed;
  });
};

export const confirmVenue = async (
  userId: string,
  challengeId: string,
): Promise<MysteryChallenge> => {
  const challenge = await datingMatchRepository.findMysteryChallengeById(challengeId);
  if (!challenge) {
    throw new Error('CHALLENGE_NOT_FOUND');
  }
  if (challenge.status !== 'ACTIVE') {
    throw new Error('CHALLENGE_NOT_ACTIVE');
  }

  const match = await datingMatchRepository.findMatchById(challenge.match_id);
  if (!match || (userId !== match.sender_id && userId !== match.receiver_id)) {
    throw new Error('UNAUTHORIZED');
  }

  const updated = await datingMatchRepository.updateMysteryChallengeStatus(challengeId, {
    reveal_stage: 'BLUR_50',
    venue_confirmed_at: new Date(),
  });
  return updated!;
};

export const setMeetingPoint = async (
  userId: string,
  challengeId: string,
  data: { venue_name: string; venue_lat: number; venue_lng: number; scheduled_at?: string },
): Promise<MysteryChallenge> => {
  const challenge = await datingMatchRepository.findMysteryChallengeById(challengeId);
  if (!challenge) {
    throw new Error('CHALLENGE_NOT_FOUND');
  }
  if (challenge.status !== 'ACTIVE') {
    throw new Error('CHALLENGE_NOT_ACTIVE');
  }

  const match = await datingMatchRepository.findMatchById(challenge.match_id);
  if (!match || (userId !== match.sender_id && userId !== match.receiver_id)) {
    throw new Error('UNAUTHORIZED');
  }

  const updates: any = {
    venue_name: data.venue_name,
    venue_lat: data.venue_lat,
    venue_lng: data.venue_lng,
    reveal_stage: 'BLUR_50',
    venue_confirmed_at: new Date(),
  };

  if (data.scheduled_at) {
    updates.scheduled_at = new Date(data.scheduled_at);
  }

  const updated = await datingMatchRepository.updateMysteryChallengeStatus(challengeId, updates);
  return updated!;
};

export const simulateGpsCheckIn = async (
  userId: string,
  challengeId: string,
): Promise<MysteryChallenge> => {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Simulated check-in is disabled in production');
  }

  const challenge = await datingMatchRepository.findMysteryChallengeById(challengeId);
  if (!challenge) {
    throw new Error('CHALLENGE_NOT_FOUND');
  }
  if (challenge.status !== 'ACTIVE' && challenge.status !== 'IN_PROGRESS') {
    throw new Error('CHALLENGE_NOT_ACTIVE');
  }

  const match = await datingMatchRepository.findMatchById(challenge.match_id);
  if (!match || (userId !== match.sender_id && userId !== match.receiver_id)) {
    throw new Error('UNAUTHORIZED');
  }

  const isSender = userId === match.sender_id;
  const now = new Date();
  const updates: any = {
    reveal_stage: 'REVEAL_100',
    [isSender ? 'sender_arrived_at' : 'receiver_arrived_at']: now,
  };

  const partnerArrived = isSender ? challenge.receiver_arrived_at : challenge.sender_arrived_at;
  if (partnerArrived) {
    updates.status = 'IN_PROGRESS';
    if (!challenge.started_at) {
      updates.started_at = now;
    }
  }

  const updated = await datingMatchRepository.updateMysteryChallengeStatus(challengeId, updates);
  return updated!;
};

export const performGpsCheckIn = async (
  userId: string,
  challengeId: string,
  latitude: number,
  longitude: number,
): Promise<{ challenge: MysteryChallenge; distanceMeters: number }> => {
  const challenge = await datingMatchRepository.findMysteryChallengeById(challengeId);
  if (!challenge) {
    throw new Error('CHALLENGE_NOT_FOUND');
  }
  if (challenge.status !== 'ACTIVE' && challenge.status !== 'IN_PROGRESS') {
    throw new Error('CHALLENGE_NOT_ACTIVE');
  }

  if (challenge.venue_lat == null || challenge.venue_lng == null) {
    throw new Error('MEETING_POINT_NOT_SET');
  }

  const match = await datingMatchRepository.findMatchById(challenge.match_id);
  if (!match || (userId !== match.sender_id && userId !== match.receiver_id)) {
    throw new Error('UNAUTHORIZED');
  }

  const distanceMeters = calculateDistanceInMeters(
    latitude,
    longitude,
    challenge.venue_lat,
    challenge.venue_lng,
  );
  if (distanceMeters > 100) {
    throw new Error(`TOO_FAR_FROM_VENUE:${Math.round(distanceMeters)}`);
  }

  const isSender = userId === match.sender_id;
  const now = new Date();
  let isLate = false;
  if (challenge.scheduled_at) {
    const scheduledTime = new Date(challenge.scheduled_at).getTime();
    if (now.getTime() - scheduledTime > 15 * 60 * 1000) {
      isLate = true;
    }
  }

  const updates: any = {
    reveal_stage: 'REVEAL_100',
    [isSender ? 'sender_arrived_at' : 'receiver_arrived_at']: now,
    [isSender ? 'sender_is_late' : 'receiver_is_late']: isLate,
  };

  const partnerArrived = isSender ? challenge.receiver_arrived_at : challenge.sender_arrived_at;
  if (partnerArrived) {
    updates.status = 'IN_PROGRESS';
    if (!challenge.started_at) {
      updates.started_at = now;
    }
  }

  const updated = await datingMatchRepository.updateMysteryChallengeStatus(challengeId, updates);
  return { challenge: updated!, distanceMeters: Math.round(distanceMeters) };
};

export const completeChallenge = async (
  userId: string,
  challengeId: string,
): Promise<MysteryChallenge> => {
  const challenge = await datingMatchRepository.findMysteryChallengeById(challengeId);
  if (!challenge) {
    throw new Error('CHALLENGE_NOT_FOUND');
  }
  if (challenge.status !== 'ACTIVE' && challenge.status !== 'IN_PROGRESS') {
    throw new Error('CHALLENGE_NOT_ACTIVE');
  }

  const match = await datingMatchRepository.findMatchById(challenge.match_id);
  if (!match || (userId !== match.sender_id && userId !== match.receiver_id)) {
    throw new Error('UNAUTHORIZED');
  }

  const updated = await datingMatchRepository.updateMysteryChallengeStatus(challengeId, {
    status: 'COMPLETED',
    completed_at: new Date(),
  });
  return updated!;
};
