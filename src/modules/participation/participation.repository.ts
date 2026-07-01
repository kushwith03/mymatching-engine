import db from '../../database/knex.js';
import { Participation, ParticipationStatus } from './participation.types.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const create = async (data: any, trx?: any): Promise<Participation> => {
  const connection = trx || db;
  const [participation] = await connection('activity_participants')
    .insert(data)
    .onConflict(['activity_id', 'user_id'])
    .merge({
      status: data.status,
      message: data.message || null,
      updated_at: new Date(),
    })
    .returning('*');
  return participation;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const findById = async (id: string, trx?: any): Promise<Participation | null> => {
  const connection = trx || db;
  return await connection('activity_participants').where({ id }).first();
};

export const findByActivityAndUser = async (
  activityId: string,
  userId: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  trx?: any,
): Promise<Participation | null> => {
  const connection = trx || db;
  return await connection('activity_participants')
    .where({ activity_id: activityId, user_id: userId })
    .first();
};

export const update = async (
  id: string,
  data: Partial<Participation>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  trx?: any,
): Promise<Participation> => {
  const connection = trx || db;
  const [updated] = await connection('activity_participants')
    .where({ id })
    .update({ ...data, updated_at: new Date() })
    .returning('*');
  return updated;
};

export const listByActivity = async (activityId: string) => {
  return await db('activity_participants')
    .join('users', 'activity_participants.user_id', '=', 'users.id')
    .leftJoin('attendance', function () {
      this.on('activity_participants.activity_id', '=', 'attendance.activity_id').andOn(
        'activity_participants.user_id',
        '=',
        'attendance.user_id',
      );
    })
    .select(
      'activity_participants.*',
      'users.display_name',
      'users.username',
      'users.profile_photo_url',
      'users.reliability_score',
      'users.completed_activities_count',
      'attendance.status as attendance_status',
    )
    .where({ 'activity_participants.activity_id': activityId })
    .orderBy('activity_participants.created_at', 'asc')
    .limit(200);
};

export const countByStatus = async (
  activityId: string,
  status: ParticipationStatus,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  trx?: any,
): Promise<number> => {
  const connection = trx || db;
  const result = await connection('activity_participants')
    .where({ activity_id: activityId, status })
    .count('id as count')
    .first();
  return parseInt(result.count as string) || 0;
};
