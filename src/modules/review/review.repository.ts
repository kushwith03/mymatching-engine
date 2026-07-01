import db from '../../database/knex.js';
import { Review, ReviewType } from './review.types.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const create = async (data: any, trx?: any): Promise<Review> => {
  const connection = trx || db;
  const [review] = await connection('reviews').insert(data).returning('*');
  return review;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const findById = async (id: string, trx?: any): Promise<Review | null> => {
  const connection = trx || db;
  return await connection('reviews').where({ id }).first();
};

export const findCounterReview = async (
  activityId: string,
  reviewerId: string,
  revieweeId: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  trx?: any,
): Promise<Review | null> => {
  const connection = trx || db;
  return await connection('reviews')
    .where({
      activity_id: activityId,
      reviewer_id: revieweeId,
      reviewee_id: reviewerId,
    })
    .first();
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const revealReviews = async (ids: string[], trx?: any): Promise<void> => {
  const connection = trx || db;
  await connection('reviews').whereIn('id', ids).update({
    is_visible: true,
    visible_at: new Date(),
  });
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const getByReviewee = async (userId: string): Promise<any[]> => {
  return await db('reviews')
    .join('users', 'reviews.reviewer_id', '=', 'users.id')
    .select(
      'reviews.*',
      'users.display_name as reviewer_name',
      'users.profile_photo_url as reviewer_photo',
    )
    .where({ reviewee_id: userId, is_visible: true })
    .orderBy('reviews.visible_at', 'desc')
    .limit(100);
};

export const getAverageRating = async (
  userId: string,
  type: ReviewType,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  trx?: any,
): Promise<{ avg_rating: number | null; total_count: number }> => {
  const connection = trx || db;
  const stats = await connection('reviews')
    .where({ reviewee_id: userId, review_type: type, is_visible: true })
    .whereNull('deleted_at')
    .avg('rating as avg_rating')
    .count('id as total_count')
    .first();

  return {
    avg_rating: parseFloat(stats.avg_rating as string) || null,
    total_count: parseInt(stats.total_count as string) || 0,
  };
};

export const getPendingForUser = async (userId: string) => {
  const participations = await db('activity_participants')
    .join('activities', 'activity_participants.activity_id', '=', 'activities.id')
    .join('users', 'activities.host_id', '=', 'users.id')
    .where({
      'activity_participants.user_id': userId,
      'activity_participants.status': 'APPROVED',
      'activities.status': 'COMPLETED',
    })
    .whereNotExists(function () {
      this.select('*')
        .from('reviews')
        .whereRaw('reviews.activity_id = activities.id')
        .andWhere('reviews.reviewer_id', userId);
    })
    .select(
      'activities.*',
      'users.display_name as host_display_name',
      'users.username as host_username',
    )
    .limit(50);

  const hosted = await db('activities')
    .join('activity_participants', 'activities.id', '=', 'activity_participants.activity_id')
    .join('users', 'activity_participants.user_id', '=', 'users.id')
    .where({
      'activities.host_id': userId,
      'activities.status': 'COMPLETED',
      'activity_participants.status': 'APPROVED',
    })
    .whereNotExists(function () {
      this.select('*')
        .from('reviews')
        .whereRaw('reviews.activity_id = activities.id')
        .andWhere('reviews.reviewer_id', userId)
        .andWhereRaw('reviews.reviewee_id = activity_participants.user_id');
    })
    .select(
      'activities.title as activity_title',
      'activity_participants.user_id as participant_id',
      'activities.id as activity_id',
      'users.display_name as participant_display_name',
      'users.username as participant_username',
    )
    .limit(50);

  return { participations, hosted };
};
