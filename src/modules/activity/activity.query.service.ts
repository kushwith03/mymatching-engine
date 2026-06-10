import db from '../../database/knex.js';
import { ActivityStatus } from './activity.types.js';

export interface ActivityFilters {
  category?: string;
  distance_meters?: number;
  latitude?: number;
  longitude?: number;
  start_date?: Date;
  end_date?: Date;
  status?: ActivityStatus;
  cursor?: string;
  limit?: number;
}

export const listMarketplace = async (filters: ActivityFilters) => {
  const limit = filters.limit || 20;
  let query = db('activities')
    .join('users', 'activities.host_id', '=', 'users.id')
    .select(
      'activities.*',
      'users.display_name as host_display_name',
      'users.reliability_score as host_reliability_score',
      'users.completed_activities_count as host_completed_activities_count'
    )
    .whereNull('activities.deleted_at')
    .orderBy('activities.start_time', 'asc')
    .orderBy('activities.id', 'asc')
    .limit(limit);

  if (filters.category) {
    query = query.where({ 'activities.category': filters.category });
  }

  if (filters.status) {
    query = query.where({ 'activities.status': filters.status });
  } else {
    query = query.whereIn('activities.status', ['OPEN', 'FULL']);
  }

  if (filters.start_date) {
    query = query.where('activities.start_time', '>=', filters.start_date);
  }

  if (filters.end_date) {
    query = query.where('activities.start_time', '<=', filters.end_date);
  }

  if (filters.latitude && filters.longitude && filters.distance_meters) {
    query = query.where(
      db.raw(`ST_DWithin(location_point, ST_MakePoint(?, ?)::geography, ?)`, [
        filters.longitude,
        filters.latitude,
        filters.distance_meters,
      ])
    );
  }

  if (filters.cursor) {
    const [cursorTime, cursorId] = Buffer.from(filters.cursor, 'base64').toString().split('|');
    query = query.where((builder) => {
      builder.where('activities.start_time', '>', cursorTime)
        .orWhere((inner) => {
          inner.where('activities.start_time', '=', cursorTime).andWhere('activities.id', '>', cursorId);
        });
    });
  }

  const activities = await query;
  
  let nextCursor = null;
  if (activities.length === limit) {
    const last = activities[activities.length - 1];
    nextCursor = Buffer.from(`${last.start_time.toISOString()}|${last.id}`).toString('base64');
  }

  return { activities, nextCursor };
};
