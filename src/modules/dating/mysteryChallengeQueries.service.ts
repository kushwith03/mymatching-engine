import * as datingMatchRepository from './datingMatch.repository.js';
import { MysteryChallenge, ChallengeStage } from './dating.types.js';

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

export const listMysteryInvitations = async (userId: string): Promise<any[]> => {
  await datingMatchRepository.expirePendingChallenges();
  return datingMatchRepository.findPendingMysteryInvitations(userId);
};

export const listMysteryHistory = async (userId: string): Promise<any[]> => {
  await datingMatchRepository.expirePendingChallenges();
  return datingMatchRepository.findMysteryHistory(userId);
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
