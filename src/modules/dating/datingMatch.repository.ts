import db from '../../database/knex.js';
import { DatingMatch, MatchStatus } from './dating.types.js';

export const createMatch = async (data: any, trx?: any): Promise<DatingMatch> => {
  const connection = trx || db;
  const { latitude, longitude, ...rest } = data;

  // Note: check_no_self_match is enforced at the DB level, no application-level check needed here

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

// Re-exports
export * from './mysteryChallenge.repository.js';
export * from './challengeStage.repository.js';
