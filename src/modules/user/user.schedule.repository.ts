import db from '../../database/knex.js';

export const getCounts = async (userId: string) => {
  const [upcoming, hosting, pending, past] = await Promise.all([
    db('activity_participants')
      .join('activities', 'activity_participants.activity_id', 'activities.id')
      .where({
        'activity_participants.user_id': userId,
        'activity_participants.status': 'APPROVED',
      })
      .whereIn('activities.status', ['OPEN', 'FULL', 'ONGOING'])
      .count('activity_participants.id as count')
      .first(),
    db('activities')
      .where({ host_id: userId })
      .whereIn('status', ['OPEN', 'FULL', 'ONGOING'])
      .count('id as count')
      .first(),
    db('activity_participants')
      .join('activities', 'activity_participants.activity_id', 'activities.id')
      .where({ 'activity_participants.user_id': userId })
      .whereIn('activity_participants.status', ['PENDING', 'WAITLISTED'])
      .whereIn('activities.status', ['OPEN', 'FULL'])
      .count('activity_participants.id as count')
      .first(),
    db('activities')
      .leftJoin('activity_participants', function () {
        this.on('activities.id', '=', 'activity_participants.activity_id').andOnVal(
          'activity_participants.user_id',
          '=',
          userId,
        );
      })
      .where(function () {
        this.where('activities.host_id', userId).orWhere('activity_participants.status', 'APPROVED');
      })
      .whereIn('activities.status', ['COMPLETED', 'CANCELLED'])
      .countDistinct('activities.id as count')
      .first(),
  ]);

  return {
    upcoming: parseInt(upcoming?.count as string) || 0,
    hosting: parseInt(hosting?.count as string) || 0,
    pending: parseInt(pending?.count as string) || 0,
    past: parseInt(past?.count as string) || 0,
  };
};

export const getHosting = async (userId: string, limit: number, cursor?: string) => {
  const query = db('activities')
    .where({ host_id: userId })
    .whereIn('status', ['OPEN', 'FULL', 'ONGOING'])
    .orderBy('start_time', 'asc')
    .limit(limit);

  if (cursor) {
    const cursorDate = new Date(cursor);
    query.where('start_time', '>', cursorDate);
  }

  return await query.select('*');
};

export const getUpcoming = async (userId: string, limit: number, cursor?: string) => {
  const query = db('activity_participants')
    .join('activities', 'activity_participants.activity_id', 'activities.id')
    .join('users', 'activities.host_id', 'users.id')
    .where({ 'activity_participants.user_id': userId, 'activity_participants.status': 'APPROVED' })
    .whereIn('activities.status', ['OPEN', 'FULL', 'ONGOING'])
    .orderBy('activities.start_time', 'asc')
    .limit(limit);

  if (cursor) {
    const cursorDate = new Date(cursor);
    query.where('activities.start_time', '>', cursorDate);
  }

  return await query.select(
    'activities.*',
    'users.display_name as host_display_name',
    'users.username as host_username',
  );
};

export const getPending = async (userId: string, limit: number, cursor?: string) => {
  const query = db('activity_participants')
    .join('activities', 'activity_participants.activity_id', 'activities.id')
    .where({ 'activity_participants.user_id': userId })
    .whereIn('activity_participants.status', ['PENDING', 'WAITLISTED'])
    .whereIn('activities.status', ['OPEN', 'FULL'])
    .orderBy('activity_participants.created_at', 'desc')
    .limit(limit);

  if (cursor) {
    const cursorDate = new Date(cursor);
    query.where('activity_participants.created_at', '<', cursorDate);
  }

  return await query.select('activities.*', 'activity_participants.status as participation_status');
};

export const getPast = async (userId: string, limit: number, cursor?: string) => {
  const query = db('activities')
    .leftJoin('activity_participants', function () {
      this.on('activities.id', '=', 'activity_participants.activity_id').andOnVal(
        'activity_participants.user_id',
        '=',
        userId,
      );
    })
    .leftJoin('users as hosts', 'activities.host_id', 'hosts.id')
    .leftJoin('attendance_outcomes', function () {
      this.on('activities.id', '=', 'attendance_outcomes.activity_id').andOnVal(
        'attendance_outcomes.user_id',
        '=',
        userId,
      );
    })
    .leftJoin('reviews', function () {
      this.on('activities.id', '=', 'reviews.activity_id').andOnVal(
        'reviews.reviewer_id',
        '=',
        userId,
      );
    })
    .where(function () {
      this.where('activities.host_id', userId).orWhere('activity_participants.status', 'APPROVED');
    })
    .whereIn('activities.status', ['COMPLETED', 'CANCELLED'])
    .orderBy('activities.start_time', 'desc')
    .limit(limit);

  if (cursor) {
    const cursorDate = new Date(cursor);
    query.where('activities.start_time', '<', cursorDate);
  }

  return await query.select(
    'activities.id',
    'activities.title',
    'activities.start_time',
    'activities.category',
    'activities.status as status',
    'hosts.display_name as host_display_name',
    'attendance_outcomes.outcome',
    'reviews.id as review_id',
  );
};
