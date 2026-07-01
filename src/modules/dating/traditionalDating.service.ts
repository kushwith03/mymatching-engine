import db from '../../database/knex.js';
import * as datingMatchRepository from './datingMatch.repository.js';
import * as datingProfileRepository from './datingProfile.repository.js';
import { CreateMatchRequestDTO, DatingMatch, MatchStatus } from './dating.types.js';
import { io } from '../../socket.js';
import { redisClient } from '../../database/redis.js';

/**
 * Service managing Traditional Dating lifecycle and location blurring until commitment.
 */
export const sendMatchRequest = async (data: CreateMatchRequestDTO): Promise<DatingMatch> => {
  if (data.sender_id === data.receiver_id) {
    throw new Error('Cannot match with yourself');
  }

  const senderProfile = await datingProfileRepository.findByUserId(data.sender_id);
  const receiverProfile = await datingProfileRepository.findByUserId(data.receiver_id);

  if (!senderProfile || !receiverProfile) {
    throw new Error('Both users must have an active Dating Profile');
  }

  const existing = await datingMatchRepository.findMatchBetweenUsers(
    data.sender_id,
    data.receiver_id,
  );
  if (existing) {
    throw new Error('Match request or relationship already exists between these users');
  }

  return datingMatchRepository.createMatch({ ...data, status: 'PENDING' });
};

export const respondToMatch = async (
  matchId: string,
  userId: string,
  responseStatus: 'ACCEPTED' | 'REJECTED',
): Promise<DatingMatch> => {
  const match = await datingMatchRepository.findMatchById(matchId);
  if (!match) {
    throw new Error('MATCH_NOT_FOUND');
  }

  if (match.receiver_id !== userId) {
    throw new Error('Unauthorized: Only receiver can respond to match invite');
  }

  if (match.status !== 'PENDING') {
    throw new Error(`Match is already in ${match.status} state`);
  }

  const updated = await datingMatchRepository.updateMatchStatus(matchId, responseStatus);
  if (!updated) {
    throw new Error('Failed to update match status');
  }

  return updated;
};

/**
 * Executes the Commitment Step. Both users lock in the date, penalizing future no-shows with 2x penalty.
 */
export const commitToDate = async (matchId: string, userId: string): Promise<DatingMatch> => {
  return db.transaction(async (trx) => {
    const match = await datingMatchRepository.findMatchById(matchId, trx);
    if (!match || match.status !== 'ACCEPTED') {
      throw new Error('Match must be ACCEPTED before committing');
    }

    if (match.sender_id !== userId && match.receiver_id !== userId) {
      throw new Error('Unauthorized participant');
    }

    const updated = await datingMatchRepository.updateMatchStatus(matchId, 'COMMITTED', trx);
    if (!updated) throw new Error('Commitment lock failed');
    return updated;
  });
};

/**
 * Process swipe actions (LIKE, PASS, SUPER_LIKE) and trigger mutual match celebrations.
 */
export const processSwipeAction = async (
  userId: string,
  targetUserId: string,
  action: 'LIKE' | 'PASS' | 'SUPER_LIKE',
): Promise<{ isMutual: boolean; match?: DatingMatch }> => {
  if (userId === targetUserId) {
    throw new Error('Cannot swipe on yourself');
  }

  if (redisClient.isOpen) {
    try {
      await redisClient.del(`dating:discovery:${userId}:20:0`);
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (err) {
      // Ignore cache invalidation errors
    }
  }

  const existing = await datingMatchRepository.findMatchBetweenUsers(userId, targetUserId);

  if (existing) {
    if (existing.sender_id === targetUserId && existing.status === 'PENDING') {
      if (action === 'LIKE' || action === 'SUPER_LIKE') {
        const updated = await datingMatchRepository.updateMatchStatus(existing.id, 'ACCEPTED');
        if (updated) {
          io.to(`user_${userId}`).emit('dating:mutual_match', {
            matchId: updated.id,
            partnerId: targetUserId,
          });
          io.to(`user_${targetUserId}`).emit('dating:mutual_match', {
            matchId: updated.id,
            partnerId: userId,
          });
          return { isMutual: true, match: updated };
        }
      } else if (action === 'PASS') {
        await datingMatchRepository.updateMatchStatus(existing.id, 'REJECTED');
        return { isMutual: false };
      }
    }
    return {
      isMutual: existing.status === 'ACCEPTED' || existing.status === 'COMMITTED',
      match: existing,
    };
  }

  const status: MatchStatus = action === 'PASS' ? 'REJECTED' : 'PENDING';
  const newMatch = await datingMatchRepository.createMatch({
    sender_id: userId,
    receiver_id: targetUserId,
    is_mystery: false,
  });

  if (status === 'REJECTED') {
    await datingMatchRepository.updateMatchStatus(newMatch.id, 'REJECTED');
  }

  return { isMutual: false, match: newMatch };
};

/**
 * Retrieves mutual matches with joined partner profile and trust details.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const getMutualMatches = async (userId: string): Promise<any[]> => {
  const matches = await db('dating_matches')
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .where((builder: any) => {
      builder.where('sender_id', userId).orWhere('receiver_id', userId);
    })
    .whereIn('status', ['ACCEPTED', 'COMMITTED', 'COMPLETED'])
    .orderBy('updated_at', 'desc');

  const results = [];
  for (const match of matches) {
    const partnerId = match.sender_id === userId ? match.receiver_id : match.sender_id;
    const partnerProfile = await db('dating_profiles').where({ user_id: partnerId }).first();
    const partnerUser = await db('users')
      .where({ id: partnerId })
      .select('id', 'username', 'display_name', 'reliability_score', 'identity_tier')
      .first();

    if (partnerUser) {
      results.push({
        ...match,
        partner: {
          ...partnerUser,
          bio: partnerProfile?.bio || null,
          gender: partnerProfile?.gender || null,
          min_required_rs: partnerProfile?.min_required_rs || 4.0,
        },
      });
    }
  }
  return results;
};
