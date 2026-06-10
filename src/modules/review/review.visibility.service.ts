import db from '../../database/knex.js';
import * as reviewRepository from './review.repository.js';
import * as aggregationService from './review.aggregation.service.js';

export const releaseVisibility = async (reviewId: string) => {
  await db.transaction(async (trx) => {
    const review = await reviewRepository.findById(reviewId, trx);
    if (!review || review.is_visible) return;

    await reviewRepository.revealReviews([reviewId], trx);
    await aggregationService.updateAggregatedRatings(review.reviewee_id, trx);
  });
};
