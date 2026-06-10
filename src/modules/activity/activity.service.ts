import db from '../../database/knex.js';
import { Activity, ActivityStatus, VALID_TRANSITIONS } from './activity.types.js';
import { trustQueue } from '../../workers/trust.worker.js';

export interface CreateActivityDTO {
  host_id: string;
  title: string;
  description?: string;
  category: string;
  venue_name?: string;
  latitude: number;
  longitude: number;
  start_time: Date;
  end_time: Date;
  max_participants: number;
}

export interface ActivityFilters {
  category?: string;
  distance_meters?: number;
  latitude?: number;
  longitude?: number;
  start_date?: Date;
  end_date?: Date;
  status?: ActivityStatus;
  cursor?: string; // base64 encoded { start_time, id }
  limit?: number;
}

export const create = async (data: CreateActivityDTO): Promise<Activity> => {
  const { latitude, longitude, ...rest } = data;
  
  const [activity] = await db('activities')
    .insert({
      ...rest,
      location_point: db.raw(`ST_SetSRID(ST_MakePoint(?, ?), 4326)`, [longitude, latitude]),
      status: 'OPEN', // Default to OPEN for MVP if no DRAFT stage needed in UI yet
    })
    .returning('*');
    
  return activity;
};

export const findById = async (id: string): Promise<Activity | null> => {
  const activity = await db('activities')
    .join('users', 'activities.host_id', '=', 'users.id')
    .select(
      'activities.*',
      'users.display_name as host_display_name',
      'users.reliability_score as host_reliability_score',
      'users.completed_activities_count as host_completed_activities_count'
    )
    .where({ 'activities.id': id })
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

export const transitionStatus = async (id: string, newStatus: ActivityStatus, hostId?: string): Promise<Activity | null> => {
  const activity = await findById(id);
  if (!activity) return null;
  
  if (hostId && activity.host_id !== hostId) {
    throw new Error('Unauthorized');
  }

  const allowed = VALID_TRANSITIONS[activity.status];
  if (!allowed.includes(newStatus)) {
    throw new Error(`Invalid status transition from ${activity.status} to ${newStatus}`);
  }

  const updated = await update(id, { status: newStatus }, hostId);

  if (newStatus === 'COMPLETED') {
    await trustQueue.add('process-activity-outcomes', { activityId: id });
  }

  return updated;
};

export const softDelete = async (id: string, hostId?: string): Promise<void> => {
  const query = db('activities').where({ id });
  if (hostId) query.andWhere({ host_id: hostId });
  
  const count = await query.update({ deleted_at: new Date() });
  if (count === 0 && hostId) throw new Error('Unauthorized or activity not found');
};

export const processAutoCompletion = async () => {
  const bufferHours = 2; // Configurable buffer
  const cutoff = new Date(Date.now() - bufferHours * 60 * 60 * 1000);

  const activities = await db('activities')
    .whereIn('status', ['OPEN', 'FULL'])
    .where('end_time', '<', cutoff)
    .whereNull('deleted_at');

  for (const activity of activities) {
    try {
      await transitionStatus(activity.id, 'COMPLETED');
    } catch (error) {
      console.error(`Auto-completion failed for activity ${activity.id}:`, error);
    }
  }
};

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

  // Geospatial filtering
  if (filters.latitude && filters.longitude && filters.distance_meters) {
    query = query.where(
      db.raw(`ST_DWithin(location_point, ST_MakePoint(?, ?)::geography, ?)`, [
        filters.longitude,
        filters.latitude,
        filters.distance_meters,
      ])
    );
  }

  // Cursor pagination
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

  return {
    activities,
    nextCursor,
  };
};
