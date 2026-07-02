import db from '../../database/knex.js';
import { MysteryChallenge } from './dating.types.js';

export const createMysteryChallenge = async (data: any, trx?: any): Promise<MysteryChallenge> => {
  const connection = trx || db;
  const [challenge] = await connection('mystery_challenges').insert(data).returning('*');
  return challenge;
};

export const findChallengeByMatchId = async (
  matchId: string,
  trx?: any,
): Promise<MysteryChallenge | null> => {
  const connection = trx || db;
  const challenge = await connection('mystery_challenges').where({ match_id: matchId }).first();
  return challenge || null;
};

export const findMysteryChallengeById = async (
  challengeId: string,
  trx?: any,
): Promise<MysteryChallenge | null> => {
  const connection = trx || db;
  const challenge = await connection('mystery_challenges').where({ id: challengeId }).first();
  return challenge || null;
};

export const updateMysteryChallengeStatus = async (
  challengeId: string,
  updates: Partial<MysteryChallenge>,
  trx?: any,
): Promise<MysteryChallenge | null> => {
  const connection = trx || db;
  const [updated] = await connection('mystery_challenges')
    .where({ id: challengeId })
    .update(updates)
    .returning('*');
  return updated || null;
};

export const findPendingMysteryInvitations = async (userId: string, trx?: any): Promise<any[]> => {
  const connection = trx || db;
  return connection('mystery_challenges')
    .join('dating_matches', 'mystery_challenges.match_id', 'dating_matches.id')
    .join('users as sender', 'dating_matches.sender_id', 'sender.id')
    .join('users as receiver', 'dating_matches.receiver_id', 'receiver.id')
    .where('mystery_challenges.status', 'INVITATION_PENDING')
    .andWhere((builder: any) => {
      builder
        .where('dating_matches.sender_id', userId)
        .orWhere('dating_matches.receiver_id', userId);
    })
    .select(
      'mystery_challenges.*',
      'dating_matches.sender_id',
      'dating_matches.receiver_id',
      'sender.display_name as sender_name',
      'sender.reliability_score as sender_rs',
      'receiver.display_name as receiver_name',
      'receiver.reliability_score as receiver_rs',
    )
    .orderBy('mystery_challenges.created_at', 'desc');
};

export const findMysteryHistory = async (userId: string, trx?: any): Promise<any[]> => {
  const connection = trx || db;
  return connection('mystery_challenges')
    .join('dating_matches', 'mystery_challenges.match_id', 'dating_matches.id')
    .join('users as sender', 'dating_matches.sender_id', 'sender.id')
    .join('users as receiver', 'dating_matches.receiver_id', 'receiver.id')
    .whereIn('mystery_challenges.status', [
      'ACTIVE',
      'IN_PROGRESS',
      'DECLINED',
      'EXPIRED',
      'COMPLETED',
    ])
    .andWhere((builder: any) => {
      builder
        .where('dating_matches.sender_id', userId)
        .orWhere('dating_matches.receiver_id', userId);
    })
    .select(
      'mystery_challenges.*',
      'dating_matches.sender_id',
      'dating_matches.receiver_id',
      'sender.display_name as sender_name',
      'receiver.display_name as receiver_name',
    )
    .orderBy('mystery_challenges.created_at', 'desc');
};

export const expirePendingChallenges = async (trx?: any): Promise<number> => {
  const connection = trx || db;
  const now = new Date();

  // Expire challenges past their expires_at
  const expired = await connection('mystery_challenges')
    .where('status', 'INVITATION_PENDING')
    .andWhere('expires_at', '<', now)
    .update({ status: 'EXPIRED' })
    .returning('match_id');

  if (expired.length > 0) {
    const matchIds = expired.map((e: any) => e.match_id);
    await connection('dating_matches').whereIn('id', matchIds).update({ status: 'CANCELLED' });
  }

  return expired.length;
};
