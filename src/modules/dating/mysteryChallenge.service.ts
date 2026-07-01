import db from '../../database/knex.js';
import * as datingMatchRepository from './datingMatch.repository.js';
import * as datingProfileRepository from './datingProfile.repository.js';
import { calculateDistanceInMeters } from '../../utils/geo.js';
import {
  MysteryChallenge,
  ChallengeStage,
  InitiateMysteryChallengeDTO,
  DATING_TRUST_CONFIG,
} from './dating.types.js';

/**
 * Service orchestrating Mystery Challenge stage progression and PostGIS geofence unlocks.
 */
export const createChallengeForMatch = async (
  matchId: string,
  title: string,
  stages: Array<{
    stageNumber: number;
    title: string;
    hintDescription: string;
    lat: number;
    lng: number;
  }>,
): Promise<MysteryChallenge> => {
  return db.transaction(async (trx) => {
    const match = await datingMatchRepository.findMatchById(matchId, trx);
    if (!match || !match.is_mystery) {
      throw new Error('Match is not configured as a Mystery Challenge');
    }

    const challenge = await datingMatchRepository.createMysteryChallenge(
      {
        match_id: matchId,
        title,
        total_stages: stages.length,
        current_stage: 1,
      },
      trx,
    );

    for (const stage of stages) {
      await datingMatchRepository.createChallengeStage(
        {
          challenge_id: challenge.id,
          stage_number: stage.stageNumber,
          title: stage.title,
          hint_description: stage.hintDescription,
          latitude: stage.lat,
          longitude: stage.lng,
          status: stage.stageNumber === 1 ? 'UNLOCKED' : 'LOCKED',
        },
        trx,
      );
    }

    return challenge;
  });
};

export const getChallengeDetails = async (
  matchId: string,
): Promise<{ challenge: MysteryChallenge; stages: ChallengeStage[] }> => {
  const challenge = await datingMatchRepository.findChallengeByMatchId(matchId);
  if (!challenge) {
    throw new Error('MYSTERY_CHALLENGE_NOT_FOUND');
  }

  const stages = await datingMatchRepository.findStagesByChallengeId(challenge.id);
  return { challenge, stages };
};

/**
 * Verifies user GPS arrival at the active stage secret venue (<100m) and unlocks next stage.
 */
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

export const initiateMysteryChallenge = async (
  userId: string,
  dto: InitiateMysteryChallengeDTO,
): Promise<MysteryChallenge> => {
  await datingMatchRepository.expirePendingChallenges();

  const profile = await datingProfileRepository.findByUserId(userId);
  if (!profile) {
    throw new Error('PROFILE_NOT_FOUND');
  }
  if (!profile.is_mystery_opt_in) {
    await datingProfileRepository.updateProfile(userId, { is_mystery_opt_in: true });
    profile.is_mystery_opt_in = true;
  }

  const rawMinRs = dto.min_required_rs ?? profile.min_required_rs;
  const minRs = rawMinRs > 5.0 ? DATING_TRUST_CONFIG.MIN_SCORE_MYSTERY : rawMinRs;
  const candidates = await datingMatchRepository.findMysteryCompatibleCandidates(
    userId,
    profile.gender,
    profile.interested_in,
    minRs,
  );

  if (!candidates || candidates.length === 0) {
    throw new Error('NO_COMPATIBLE_CANDIDATE_FOUND');
  }

  // Pick highest reliability score candidate
  candidates.sort((a, b) => b.reliability_score - a.reliability_score);
  const selectedCandidate = candidates[0];

  return db.transaction(async (trx) => {
    const match = await datingMatchRepository.createMatch(
      {
        sender_id: userId,
        receiver_id: selectedCandidate.user_id,
        status: 'PENDING',
        is_mystery: true,
        venue_name: `${dto.category} Venue (Revealed upon acceptance)`,
        latitude: dto.latitude,
        longitude: dto.longitude,
      },
      trx,
    );

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    const challenge = await datingMatchRepository.createMysteryChallenge(
      {
        match_id: match.id,
        title: `${dto.category} Mystery Challenge`,
        category: dto.category,
        total_stages: 3,
        current_stage: 1,
        sender_accepted: true,
        receiver_accepted: false,
        status: 'INVITATION_PENDING',
        expires_at: expiresAt,
      },
      trx,
    );

    return challenge;
  });
};

export const respondToMysteryChallenge = async (
  userId: string,
  challengeId: string,
  action: 'ACCEPT' | 'DECLINE',
): Promise<MysteryChallenge> => {
  await datingMatchRepository.expirePendingChallenges();

  const challenge = await datingMatchRepository.findMysteryChallengeById(challengeId);
  if (!challenge) {
    throw new Error('CHALLENGE_NOT_FOUND');
  }
  if (challenge.status !== 'INVITATION_PENDING') {
    throw new Error('CHALLENGE_NOT_PENDING');
  }

  const match = await datingMatchRepository.findMatchById(challenge.match_id);
  if (!match) {
    throw new Error('MATCH_NOT_FOUND');
  }
  if (userId !== match.sender_id && userId !== match.receiver_id) {
    throw new Error('UNAUTHORIZED');
  }

  return db.transaction(async (trx) => {
    if (action === 'DECLINE') {
      const updatedChallenge = await datingMatchRepository.updateMysteryChallengeStatus(
        challengeId,
        { status: 'DECLINED' },
        trx,
      );
      await datingMatchRepository.updateMatchStatus(match.id, 'REJECTED', trx);
      return updatedChallenge!;
    }

    const updates: Partial<MysteryChallenge> = {};
    if (userId === match.sender_id) updates.sender_accepted = true;
    if (userId === match.receiver_id) updates.receiver_accepted = true;

    const newSenderAccepted = updates.sender_accepted ?? challenge.sender_accepted;
    const newReceiverAccepted = updates.receiver_accepted ?? challenge.receiver_accepted;

    if (newSenderAccepted && newReceiverAccepted) {
      updates.status = 'ACTIVE';
      updates.reveal_stage = 'BLUR_20';
      await datingMatchRepository.updateMatchStatus(match.id, 'ACCEPTED', trx);
    }

    const updatedChallenge = await datingMatchRepository.updateMysteryChallengeStatus(
      challengeId,
      updates,
      trx,
    );
    return updatedChallenge!;
  });
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const listMysteryInvitations = async (userId: string): Promise<any[]> => {
  await datingMatchRepository.expirePendingChallenges();
  return datingMatchRepository.findPendingMysteryInvitations(userId);
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const listMysteryHistory = async (userId: string): Promise<any[]> => {
  await datingMatchRepository.expirePendingChallenges();
  return datingMatchRepository.findMysteryHistory(userId);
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

export const getPartnerPhotoReveal = async (
  userId: string,
  challengeId: string,
): Promise<{
  partner_name: string;
  photo_url: string | null;
  reveal_stage: string;
  venue_confirmed_at: Date | null;
}> => {
  const challenge = await datingMatchRepository.findMysteryChallengeById(challengeId);
  if (!challenge) {
    throw new Error('CHALLENGE_NOT_FOUND');
  }

  const match = await datingMatchRepository.findMatchById(challenge.match_id);
  if (!match || (userId !== match.sender_id && userId !== match.receiver_id)) {
    throw new Error('UNAUTHORIZED');
  }

  const partnerId = userId === match.sender_id ? match.receiver_id : match.sender_id;
  const partner = await datingMatchRepository.findUserPhotoAndName(partnerId);
  if (!partner) {
    throw new Error('PARTNER_NOT_FOUND');
  }

  return {
    partner_name: partner.display_name || 'Mystery Partner',
    photo_url: partner.profile_photo_url,
    reveal_stage: challenge.reveal_stage || 'BLUR_20',
    venue_confirmed_at: challenge.venue_confirmed_at,
  };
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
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

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
    // > 15 minutes grace period
    if (now.getTime() - scheduledTime > 15 * 60 * 1000) {
      isLate = true;
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
