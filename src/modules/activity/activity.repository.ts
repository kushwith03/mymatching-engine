import db from '../../database/knex.js';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { Activity, ActivityStatus } from './activity.types.js';
import { config } from '../../config/index.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const create = async (data: any): Promise<Activity> => {
  const { latitude, longitude, ...rest } = data;

  const [activity] = await db('activities')
    .insert({
      ...rest,
      location_point: db.raw(`ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography`, [
        longitude,
        latitude,
      ]),
    })
    .returning('*');

  return activity;
};

export const findById = async (
  id: string,
  blurLocation = false,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  trx?: any,
): Promise<Activity | null> => {
  const connection = trx || db;
  const query = connection('activities').leftJoin('users', 'activities.host_id', 'users.id');

  if (blurLocation) {
    const blurSecret = config.security.locationBlurSecret;
    query.select(
      'activities.id',
      'activities.host_id',
      'activities.title',
      'activities.description',
      'activities.category',
      'activities.venue_locality', // Exclude venue_name
      'activities.start_time',
      'activities.end_time',
      'activities.max_participants',
      'activities.approved_count',
      'activities.waitlist_count',
      'activities.status',
      'activities.min_reliability_score',
      'activities.require_identity_tier',
      'activities.is_urgent',
      'activities.urgent_at',
      'activities.group_id',
      'activities.min_trust_score',
      'activities.recurrence_pattern',
      'activities.created_at',
      'activities.updated_at',
      'activities.deleted_at',
      db.raw(
        `ST_AsText(ST_Translate(
        activities.location_point::geometry, 
        ((get_byte(hmac(activities.id::text::bytea, ?::bytea, 'sha256'), 0) % 200) - 100) * 0.0001, 
        ((get_byte(hmac(activities.id::text::bytea, ?::bytea, 'sha256'), 1) % 200) - 100) * 0.0001
      )) as location_blurred`,
        [blurSecret, blurSecret],
      ),
      'users.display_name as host_display_name',
      'users.username as host_username',
      'users.reliability_score as host_reliability_score',
      'users.completed_activities_count as host_completed_activities_count',
    );
  } else {
    query.select(
      'activities.*',
      db.raw('ST_AsText(activities.location_point) as location_point'),
      'users.display_name as host_display_name',
      'users.username as host_username',
      'users.reliability_score as host_reliability_score',
      'users.completed_activities_count as host_completed_activities_count',
    );
  }

  const activity = await query
    .where('activities.id', id)
    .whereNull('activities.deleted_at')
    .first();

  return activity || null;
};

export const update = async (
  id: string,
  data: Partial<Activity>,
  hostId?: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  trx?: any,
): Promise<Activity | null> => {
  const connection = trx || db;
  const query = connection('activities').where({ id });

  if (hostId) {
    query.andWhere({ host_id: hostId });
  }

  const [activity] = await query.update({ ...data, updated_at: new Date() }).returning('*');
  return activity || null;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const softDelete = async (id: string, hostId?: string, trx?: any): Promise<number> => {
  const connection = trx || db;
  const query = connection('activities').where({ id });
  if (hostId) query.andWhere({ host_id: hostId });

  return await query.update({ deleted_at: new Date() });
};

export const getExpiredOpenActivities = async (cutoff: Date): Promise<Activity[]> => {
  return await db('activities')
    .whereIn('status', ['OPEN', 'PUBLISHED', 'FULL', 'ONGOING'])
    .where('end_time', '<', cutoff)
    .whereNull('deleted_at');
};
