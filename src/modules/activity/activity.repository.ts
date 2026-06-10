import db from '../../database/knex.js';
import { Activity, ActivityStatus } from './activity.types.js';

export const create = async (data: any): Promise<Activity> => {
  const { latitude, longitude, ...rest } = data;
  
  const [activity] = await db('activities')
    .insert({
      ...rest,
      location_point: db.raw(`ST_SetSRID(ST_MakePoint(?, ?), 4326)`, [longitude, latitude]),
    })
    .returning('*');
    
  return activity;
};

export const findById = async (id: string): Promise<Activity | null> => {
  const activity = await db('activities')
    .leftJoin('users', 'activities.host_id', 'users.id')
    .select(
      'activities.*',
      'users.display_name as host_display_name',
      'users.reliability_score as host_reliability_score',
      'users.completed_activities_count as host_completed_activities_count'
    )
    .where('activities.id', id)
    .whereNull('activities.deleted_at')
    .first();
  return activity || null;
};

export const update = async (id: string, data: Partial<Activity>, hostId?: string): Promise<Activity | null> => {
  const query = db('activities').where({ id });
  
  if (hostId) {
    query.andWhere({ host_id: hostId });
  }

  const [activity] = await query.update({ ...data, updated_at: new Date() }).returning('*');
  return activity || null;
};

export const softDelete = async (id: string, hostId?: string): Promise<number> => {
  const query = db('activities').where({ id });
  if (hostId) query.andWhere({ host_id: hostId });
  
  return await query.update({ deleted_at: new Date() });
};

export const getExpiredOpenActivities = async (cutoff: Date): Promise<Activity[]> => {
  return await db('activities')
    .whereIn('status', ['OPEN', 'FULL'])
    .where('end_time', '<', cutoff)
    .whereNull('deleted_at');
};
