import db from '../../database/knex.js';
import { DatingProfile, CreateDatingProfileDTO, UpdateDatingProfileDTO } from './dating.types.js';

export const createProfile = async (
  data: CreateDatingProfileDTO,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  trx?: any,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  existingUser?: any,
): Promise<DatingProfile> => {
  const connection = trx || db;
  const user = existingUser || (await connection('users').where({ id: data.user_id }).first());
  if (!user) throw new Error('User not found');

  const intents = user.active_intents || [];
  const updatedIntents = intents.includes('DATING') ? intents : [...intents, 'DATING'];

  const prefs =
    typeof user.connection_preferences === 'string'
      ? JSON.parse(user.connection_preferences)
      : user.connection_preferences || {};

  const newPrefs = {
    ...prefs,
    interested_in: data.interested_in,
    min_age_preference: data.min_age_preference ?? 18,
    max_age_preference: data.max_age_preference ?? 99,
    max_distance_km: data.max_distance_km ?? 25,
    is_mystery_opt_in: data.is_mystery_opt_in ?? false,
    min_required_rs: data.min_required_rs ?? 4.0,
  };

  await connection('users')
    .where({ id: data.user_id })
    .update({
      bio: data.bio ?? user.bio,
      gender: data.gender ?? user.gender,
      active_intents: updatedIntents,
      connection_preferences: newPrefs,
      updated_at: connection.fn.now(),
    });

  const profile = await findByUserId(data.user_id, trx);
  if (!profile) throw new Error('Failed to create or fetch profile');
  return profile;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const findByUserId = async (userId: string, trx?: any): Promise<DatingProfile | null> => {
  const connection = trx || db;
  const profile = await connection('dating_profiles').where({ user_id: userId }).first();
  return profile || null;
};

export const updateProfile = async (
  userId: string,
  updates: UpdateDatingProfileDTO,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  trx?: any,
): Promise<DatingProfile | null> => {
  const connection = trx || db;
  const existingUser = await connection('users').where({ id: userId }).first();
  if (!existingUser) return null;

  const prefs =
    typeof existingUser.connection_preferences === 'string'
      ? JSON.parse(existingUser.connection_preferences)
      : existingUser.connection_preferences || {};

  const newPrefs = { ...prefs };
  if (updates.interested_in !== undefined) newPrefs.interested_in = updates.interested_in;
  if (updates.min_age_preference !== undefined)
    newPrefs.min_age_preference = updates.min_age_preference;
  if (updates.max_age_preference !== undefined)
    newPrefs.max_age_preference = updates.max_age_preference;
  if (updates.max_distance_km !== undefined) newPrefs.max_distance_km = updates.max_distance_km;
  if (updates.is_mystery_opt_in !== undefined)
    newPrefs.is_mystery_opt_in = updates.is_mystery_opt_in;
  if (updates.min_required_rs !== undefined) newPrefs.min_required_rs = updates.min_required_rs;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const userUpdates: any = {
    connection_preferences: newPrefs,
    updated_at: connection.fn.now(),
  };
  if (updates.bio !== undefined) userUpdates.bio = updates.bio;
  if (updates.gender !== undefined) userUpdates.gender = updates.gender;

  await connection('users').where({ id: userId }).update(userUpdates);
  return findByUserId(userId, trx);
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const deleteProfile = async (userId: string, trx?: any): Promise<boolean> => {
  const connection = trx || db;
  const existingUser = await connection('users').where({ id: userId }).first();
  if (!existingUser) return false;

  const intents = (existingUser.active_intents || []).filter((i: string) => i !== 'DATING');
  const updatedCount = await connection('users').where({ id: userId }).update({
    active_intents: intents,
    updated_at: connection.fn.now(),
  });
  return updatedCount > 0;
};

/**
 * Finds candidate profiles matching gender interest, mystery opt-in, and Reliability Score thresholds.
 */
export const findCandidates = async (
  userId: string,
  userGender: string,
  interestedIn: string[],
  minRs: number,
  latitude: number | undefined,
  longitude: number | undefined,
  maxDistanceKm: number,
  limit = 20,
  offset = 0,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  trx?: any,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): Promise<any[]> => {
  const connection = trx || db;
  let qb = connection('dating_profiles')
    .join('users', 'dating_profiles.user_id', 'users.id')
    .whereIn('dating_profiles.gender', interestedIn)
    .andWhere('dating_profiles.user_id', '!=', userId)
    .whereNotIn(
      'dating_profiles.user_id',
      connection('user_blocks').where('user_id', userId).select('blocked_user_id'),
    )
    .whereNotIn(
      'dating_profiles.user_id',
      connection('user_blocks').where('blocked_user_id', userId).select('user_id'),
    )
    .andWhere('users.reliability_score', '>=', minRs);

  if (latitude !== undefined && longitude !== undefined) {
    qb = qb.whereRaw(
      'ST_DWithin(users.last_known_location, ST_SetSRID(ST_MakePoint(?, ?), 4326), ?)',
      [longitude, latitude, maxDistanceKm * 1000],
    );
  }

  return qb
    .select(
      'dating_profiles.*',
      'users.username',
      'users.display_name',
      'users.reliability_score',
      'users.identity_tier',
    )
    .limit(limit)
    .offset(offset);
};
