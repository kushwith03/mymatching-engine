import db from '../../database/knex.js';
import * as reviewRepository from './review.repository.js';
import * as aggregationService from './review.aggregation.service.js';

import * as notificationService from '../notification/notification.service.js';
import { NotificationType } from '../notification/notification.types.js';

export const releaseVisibility = async (reviewId: string) => {
  await db.transaction(async (trx) => {
    const review = await reviewRepository.findById(reviewId, trx);
    if (!review || review.is_visible) return;

    await reviewRepository.revealReviews([reviewId], trx);
    await aggregationService.updateAggregatedRatings(review.reviewee_id, trx);

    const activity = await trx('activities').where({ id: review.activity_id }).first();

    await notificationService.createNotification(
      {
        recipient_id: review.reviewee_id,
        actor_id: review.reviewer_id,
        activity_id: review.activity_id,
        type: NotificationType.REVIEW_RECEIVED,
        title: 'New Review!',
        body: `A review from your activity "${activity.title}" is now visible.`,
      },
      trx,
    );
  });
};
