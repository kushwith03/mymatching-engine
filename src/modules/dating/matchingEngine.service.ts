import db from '../../database/knex.js';
import * as datingProfileRepository from './datingProfile.repository.js';
import { CandidateDiscoveryQueryDTO } from './dating.types.js';
import { redisClient } from '../../database/redis.js';

/**
 * Matching Engine executing intent-first compatibility filtering and spatial proximity search.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const discoverCandidates = async (query: CandidateDiscoveryQueryDTO): Promise<any[]> => {
  const cacheKey = `dating:discovery:${query.user_id}:${query.limit ?? 20}:${query.offset ?? 0}`;
  if (redisClient.isOpen) {
    try {
      const cached = await redisClient.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (err) {
      // Ignore cache retrieval errors
    }
  }

  const profile = await datingProfileRepository.findByUserId(query.user_id);
  if (!profile) {
    throw new Error('DATING_PROFILE_NOT_FOUND');
  }

  if (query.latitude !== undefined && query.longitude !== undefined) {
    await db('users')
      .where({ id: query.user_id })
      .update({
        last_known_location: db.raw('ST_SetSRID(ST_MakePoint(?, ?), 4326)', [
          query.longitude,
          query.latitude,
        ]),
      });
  }

  // Use repository findCandidates with memory/PostGIS filtering
  const candidates = await datingProfileRepository.findCandidates(
    query.user_id,
    profile.gender,
    profile.interested_in,
    profile.min_required_rs,
    query.latitude,
    query.longitude,
    profile.max_distance_km,
    query.limit ?? 20,
    query.offset ?? 0,
  );

  // Filter out candidates who have already been swiped on or matched
  const existingMatches = await db('dating_matches')
    .where('sender_id', query.user_id)
    .orWhere('receiver_id', query.user_id)
    .select('sender_id', 'receiver_id', 'status');

  const excludedIds = new Set<string>();
  for (const m of existingMatches) {
    if (m.sender_id === query.user_id) {
      excludedIds.add(m.receiver_id);
    } else if (m.receiver_id === query.user_id && m.status !== 'PENDING') {
      excludedIds.add(m.sender_id);
    }
  }

  const result = candidates.filter((c) => !excludedIds.has(c.user_id));

  if (redisClient.isOpen) {
    try {
      await redisClient.setEx(cacheKey, 60, JSON.stringify(result));
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (err) {
      // Ignore cache storage errors
    }
  }

  return result;
};
