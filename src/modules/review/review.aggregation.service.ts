import db from '../../database/knex.js';
import * as reviewRepository from './review.repository.js';
import { ReviewType } from './review.types.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const updateAggregatedRatings = async (userId: string, trx?: any) => {
  const connection = trx || db;

  const hostStats = await reviewRepository.getAverageRating(
    userId,
    ReviewType.PARTICIPANT_REVIEWING_HOST,
    trx,
  );
  const participantStats = await reviewRepository.getAverageRating(
    userId,
    ReviewType.HOST_REVIEWING_PARTICIPANT,
    trx,
  );

  await connection('users').where({ id: userId }).update({
    host_rating: hostStats.avg_rating,
    participant_rating: participantStats.avg_rating,
    updated_at: new Date(),
  });
};
