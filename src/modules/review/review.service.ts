import db from '../../database/knex.js';
import { Review, ReviewType, REVIEW_CONFIG } from './review.types.js';
import * as activityService from '../activity/activity.service.js';
import * as participationService from '../participation/participation.service.js';
import { trustQueue } from '../../workers/trust.worker.js';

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

    // Determine review type
    let reviewType: ReviewType;
    if (activity.host_id === params.reviewer_id) {
      reviewType = ReviewType.HOST_REVIEWING_PARTICIPANT;
    } else if (activity.host_id === params.reviewee_id) {
      reviewType = ReviewType.PARTICIPANT_REVIEWING_HOST;
    } else {
      throw new Error('One of the parties must be the activity host');
    }

    // Eligibility check (Participation record must be APPROVED)
    const pReviewer = await trx('activity_participants')
      .where({ activity_id: params.activity_id, user_id: params.reviewer_id })
      .first();
    const pReviewee = await trx('activity_participants')
      .where({ activity_id: params.activity_id, user_id: params.reviewee_id })
      .first();

    // Hosts don't have participation records for their own activities, so we check roles
    const isReviewerHost = activity.host_id === params.reviewer_id;
    const isRevieweeHost = activity.host_id === params.reviewee_id;

    if (!isReviewerHost && (!pReviewer || pReviewer.status !== 'APPROVED')) {
      throw new Error('Reviewer did not participate in this activity');
    }
    if (!isRevieweeHost && (!pReviewee || pReviewee.status !== 'APPROVED')) {
      throw new Error('Reviewee did not participate in this activity');
    }

    // Insert review
    const [review] = await trx('reviews')
      .insert({
        activity_id: params.activity_id,
        reviewer_id: params.reviewer_id,
        reviewee_id: params.reviewee_id,
        review_type: reviewType,
        rating: params.rating,
        comment: params.comment || null,
        is_visible: false,
      })
      .returning('*');

    // Mutual lock check
    const counterReview = await trx('reviews')
      .where({
        activity_id: params.activity_id,
        reviewer_id: params.reviewee_id,
        reviewee_id: params.reviewer_id,
      })
      .first();

    if (counterReview) {
      // Reveal both
      await trx('reviews')
        .whereIn('id', [review.id, counterReview.id])
        .update({
          is_visible: true,
          visible_at: new Date(),
        });
      
      // Update aggregated ratings
      await updateAggregatedRatings(params.reviewer_id, trx);
      await updateAggregatedRatings(params.reviewee_id, trx);
    } else {
      // Queue visibility release job (48h)
      await trustQueue.add('release-review-visibility', { reviewId: review.id }, {
        delay: REVIEW_CONFIG.VISIBILITY_TIMEOUT_HOURS * 60 * 60 * 1000,
      });
    }

    return review;
  });
};

export const updateAggregatedRatings = async (userId: string, trx?: any) => {
  const connection = trx || db;
  
  // Host rating
  const hostStats = await connection('reviews')
    .where({ reviewee_id: userId, review_type: ReviewType.PARTICIPANT_REVIEWING_HOST, is_visible: true })
    .whereNull('deleted_at')
    .avg('rating as avg_rating')
    .count('id as total_count')
    .first();

  // Participant rating
  const participantStats = await connection('reviews')
    .where({ reviewee_id: userId, review_type: ReviewType.HOST_REVIEWING_PARTICIPANT, is_visible: true })
    .whereNull('deleted_at')
    .avg('rating as avg_rating')
    .count('id as total_count')
    .first();

  await connection('users').where({ id: userId }).update({
    host_rating: parseFloat(hostStats.avg_rating as string) || null,
    participant_rating: parseFloat(participantStats.avg_rating as string) || null,
    updated_at: new Date(),
  });
};

export const getByReviewee = async (userId: string) => {
  return await db('reviews')
    .join('users', 'reviews.reviewer_id', '=', 'users.id')
    .select('reviews.*', 'users.display_name as reviewer_name', 'users.profile_photo_url as reviewer_photo')
    .where({ reviewee_id: userId, is_visible: true })
    .orderBy('reviews.visible_at', 'desc');
};

export const releaseVisibility = async (reviewId: string) => {
  await db.transaction(async (trx) => {
    const review = await trx('reviews').where({ id: reviewId }).first();
    if (!review || review.is_visible) return;

    await trx('reviews').where({ id: reviewId }).update({
      is_visible: true,
      visible_at: new Date(),
    });

    await updateAggregatedRatings(review.reviewee_id, trx);
  });
};

export const getPendingReviews = async (userId: string) => {
  // Find activities where user participated but hasn't reviewed the host, or host hasn't reviewed user
  // Simplified for MVP: Activities user joined where they haven't submitted a review for the host yet.
  const participations = await db('activity_participants')
    .join('activities', 'activity_participants.activity_id', '=', 'activities.id')
    .where({ 'activity_participants.user_id': userId, 'activity_participants.status': 'APPROVED', 'activities.status': 'COMPLETED' })
    .whereNotExists(function() {
      this.select('*').from('reviews').whereRaw('reviews.activity_id = activities.id').andWhere('reviews.reviewer_id', userId);
    })
    .select('activities.*');

  // Also hosted activities where participants haven't been reviewed
  const hosted = await db('activities')
    .join('activity_participants', 'activities.id', '=', 'activity_participants.activity_id')
    .where({ 'activities.host_id': userId, 'activities.status': 'COMPLETED', 'activity_participants.status': 'APPROVED' })
    .whereNotExists(function() {
      this.select('*').from('reviews').whereRaw('reviews.activity_id = activities.id').andWhere('reviews.reviewer_id', userId).andWhereRaw('reviews.reviewee_id = activity_participants.user_id');
    })
    .select('activities.title as activity_title', 'activity_participants.user_id as participant_id', 'activities.id as activity_id');

  return { participations, hosted };
};
