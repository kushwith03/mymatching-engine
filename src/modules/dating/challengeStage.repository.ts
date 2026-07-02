import db from '../../database/knex.js';
import { ChallengeStage } from './dating.types.js';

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
