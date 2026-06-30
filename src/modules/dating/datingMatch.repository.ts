import db from '../../database/knex.js';
import { DatingMatch, MysteryChallenge, ChallengeStage, MatchStatus } from './dating.types.js';

export const createMatch = async (data: any, trx?: any): Promise<DatingMatch> => {
  const connection = trx || db;
  const { latitude, longitude, ...rest } = data;

  // Application-level enforcement of DB check_no_self_match constraint
  if (rest.sender_id && rest.receiver_id && rest.sender_id === rest.receiver_id) {
    throw new Error('check_no_self_match violation: sender_id cannot be the same as receiver_id');
  }

  const insertData: any = { ...rest };
  if (latitude !== undefined && longitude !== undefined) {
    insertData.venue_location = connection.raw(`ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography`, [
      longitude,
      latitude,
    ]);
  }

  const [match] = await connection('dating_matches').insert(insertData).returning('*');
  return match;
};

export const findMatchById = async (matchId: string, trx?: any): Promise<DatingMatch | null> => {
  const connection = trx || db;
  const match = await connection('dating_matches').where({ id: matchId }).first();
  return match || null;
};

export const findMatchBetweenUsers = async (
  userA: string,
  userB: string,
  trx?: any,
): Promise<DatingMatch | null> => {
  const connection = trx || db;
  const match = await connection('dating_matches')
    .where((builder: any) => {
      builder
        .where({ sender_id: userA, receiver_id: userB })
        .orWhere({ sender_id: userB, receiver_id: userA });
    })
    .first();
  return match || null;
};

export const updateMatchStatus = async (
  matchId: string,
  status: MatchStatus,
  trx?: any,
): Promise<DatingMatch | null> => {
  const connection = trx || db;
  const [updated] = await connection('dating_matches')
    .where({ id: matchId })
    .update({ status, updated_at: connection.fn.now() })
    .returning('*');
  return updated || null;
};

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

export const createChallengeStage = async (data: any, trx?: any): Promise<ChallengeStage> => {
  const connection = trx || db;
  const { latitude, longitude, ...rest } = data;

  const [stage] = await connection('challenge_stages')
    .insert({
      ...rest,
      secret_location: connection.raw(`ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography`, [
        longitude,
        latitude,
      ]),
    })
    .returning('*');
  return stage;
};

export const findStagesByChallengeId = async (
  challengeId: string,
  trx?: any,
): Promise<ChallengeStage[]> => {
  const connection = trx || db;
  return connection('challenge_stages')
    .where({ challenge_id: challengeId })
    .orderBy('stage_number', 'asc');
};

export const updateStageStatus = async (
  stageId: string,
  status: string,
  completedAt?: Date | null,
  trx?: any,
): Promise<ChallengeStage | null> => {
  const connection = trx || db;
  const updatePayload: any = { status };
  if (completedAt !== undefined) updatePayload.completed_at = completedAt;

  const [updated] = await connection('challenge_stages')
    .where({ id: stageId })
    .update(updatePayload)
    .returning('*');
  return updated || null;
};

/**
 * PostGIS spatial query to check if user coordinates are within threshold radius (meters) of a stage secret location.
 */
export const checkStageGeofence = async (
  stageId: string,
  lat: number,
  lng: number,
  radiusMeters = 100,
  trx?: any,
): Promise<boolean> => {
  const connection = trx || db;
  const result = await connection('challenge_stages')
    .where({ id: stageId })
    .whereRaw(`ST_DWithin(secret_location, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography, ?)`, [
      lng,
      lat,
      radiusMeters,
    ])
    .first();
  return !!result;
};

export const findMysteryCompatibleCandidates = async (
  userId: string,
  userGender: string,
  interestedIn: string[],
  minRs: number,
  trx?: any,
): Promise<any[]> => {
  const connection = trx || db;

  // Find users matching criteria who don't already have an existing match with userId
  const existingMatchUserIds = connection('dating_matches')
    .where('sender_id', userId)
    .select('receiver_id')
    .union((builder: any) => {
      builder.select('sender_id').from('dating_matches').where('receiver_id', userId);
    });

  return connection('dating_profiles')
    .join('users', 'dating_profiles.user_id', 'users.id')
    .where('dating_profiles.is_mystery_opt_in', true)
    .whereIn('dating_profiles.gender', interestedIn)
    .andWhere('dating_profiles.user_id', '!=', userId)
    .andWhere('users.reliability_score', '>=', minRs)
    .whereNotIn('dating_profiles.user_id', existingMatchUserIds)
    .select(
      'dating_profiles.*',
      'users.username',
      'users.display_name',
      'users.reliability_score',
      'users.identity_tier',
    )
    .limit(10);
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

export const findUserPhotoAndName = async (
  userId: string,
  trx?: any,
): Promise<{ display_name: string; profile_photo_url: string | null } | null> => {
  const connection = trx || db;
  const user = await connection('users')
    .where({ id: userId })
    .select('display_name', 'profile_photo_url')
    .first();
  return user || null;
};
