import db from '../../database/knex.js';
import { Review, ReviewType, REVIEW_CONFIG } from './review.types.js';
import * as reviewRepository from './review.repository.js';
import * as aggregationService from './review.aggregation.service.js';
import * as visibilityService from './review.visibility.service.js';
import { trustQueue } from '../../workers/trust.worker.js';
import * as notificationService from '../notification/notification.service.js';
import { NotificationType } from '../notification/notification.types.js';

export const createReview = async (params: {
  activity_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment?: string;
}): Promise<Review> => {
  return await db.transaction(async (trx) => {
    const activity = await trx('activities').where({ id: params.activity_id }).first();
    if (!activity) throw new Error('Activity not found');

    if (activity.status !== 'COMPLETED') {
      throw new Error('Can only review after activity completion');
    }

    if (params.reviewer_id === params.reviewee_id) {
      throw new Error('Self-review is not allowed');
    }

    // Role verification
    let reviewType: ReviewType;
    if (activity.host_id === params.reviewer_id) {
      reviewType = ReviewType.HOST_REVIEWING_PARTICIPANT;
    } else if (activity.host_id === params.reviewee_id) {
      reviewType = ReviewType.PARTICIPANT_REVIEWING_HOST;
    } else {
      throw new Error('One of the parties must be the activity host');
    }

    // Eligibility check
    const isReviewerHost = activity.host_id === params.reviewer_id;
    const isRevieweeHost = activity.host_id === params.reviewee_id;

    if (!isReviewerHost) {
      const p = await trx('activity_participants')
        .where({ activity_id: params.activity_id, user_id: params.reviewer_id })
        .first();
      if (!p || p.status !== 'APPROVED') throw new Error('Reviewer ineligible');
    }
    if (!isRevieweeHost) {
      const p = await trx('activity_participants')
        .where({ activity_id: params.activity_id, user_id: params.reviewee_id })
        .first();
      if (!p || p.status !== 'APPROVED') throw new Error('Reviewee ineligible');
    }

    const review = await reviewRepository.create(
      {
        activity_id: params.activity_id,
        reviewer_id: params.reviewer_id,
        reviewee_id: params.reviewee_id,
        review_type: reviewType,
        rating: params.rating,
        comment: params.comment || null,
        is_visible: false,
      },
      trx,
    );

    const counterReview = await reviewRepository.findCounterReview(
      params.activity_id,
      params.reviewer_id,
      params.reviewee_id,
      trx,
    );

    if (counterReview) {
      await reviewRepository.revealReviews([review.id, counterReview.id], trx);
      await aggregationService.updateAggregatedRatings(params.reviewer_id, trx);
      await aggregationService.updateAggregatedRatings(params.reviewee_id, trx);

      // Notify both parties that reviews are revealed
      await notificationService.createNotification(
        {
          recipient_id: params.reviewee_id,
          actor_id: params.reviewer_id,
          activity_id: params.activity_id,
          type: NotificationType.REVIEW_RECEIVED,
          title: 'New Review!',
          body: `A review from your recent activity "${activity.title}" is now visible.`,
        },
        trx,
      );

      await notificationService.createNotification(
        {
          recipient_id: params.reviewer_id,
          actor_id: params.reviewee_id,
          activity_id: params.activity_id,
          type: NotificationType.REVIEW_RECEIVED,
          title: 'Review Revealed',
          body: `The review you wrote for "${activity.title}" is now visible to the recipient.`,
        },
        trx,
      );
    } else {
      try {
        await trustQueue.add(
          'release-review-visibility',
          { reviewId: review.id },
          {
            delay: REVIEW_CONFIG.VISIBILITY_TIMEOUT_HOURS * 60 * 60 * 1000,
          },
        );
      } catch (e) {
        console.warn('Queue Error: Could not schedule review lock release (Redis down)');
      }
    }

    return review;
  });
};

export const updateAggregatedRatings = async (userId: string, trx?: any) => {
  await aggregationService.updateAggregatedRatings(userId, trx);
};

export const getByReviewee = async (userId: string) => {
  return await reviewRepository.getByReviewee(userId);
};

export const releaseVisibility = async (reviewId: string) => {
  await visibilityService.releaseVisibility(reviewId);
};

export const getPendingReviews = async (userId: string) => {
  return await reviewRepository.getPendingForUser(userId);
};
