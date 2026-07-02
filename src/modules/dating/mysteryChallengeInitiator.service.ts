import db from '../../database/knex.js';
import * as datingMatchRepository from './datingMatch.repository.js';
import * as datingProfileRepository from './datingProfile.repository.js';
import {
  MysteryChallenge,
  InitiateMysteryChallengeDTO,
  DATING_TRUST_CONFIG,
} from './dating.types.js';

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
