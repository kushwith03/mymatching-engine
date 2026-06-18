import db from '../../database/knex.js';
import { ActivityStatus } from './activity.types.js';
import { config } from '../../config/index.js';

export interface ActivityFilters {
  category?: string;
  distance_meters?: number;
  latitude?: number;
  longitude?: number;
  start_date?: Date;
  end_date?: Date;
  status?: ActivityStatus;
  is_urgent?: boolean;
  starting_soon?: boolean;
  beginner_friendly?: boolean;
  verified_host?: boolean;
  high_trust?: boolean;
  new_activities?: boolean;
  cursor?: string;
  limit?: number;
  query?: string;
  current_user_id?: string;
  group_id?: string;
}

export const listMarketplace = async (filters: ActivityFilters) => {
  let parsedLimit = 20;
  if (typeof filters.limit === 'number' && !isNaN(filters.limit)) {
    parsedLimit = filters.limit;
  }
  const limit = Math.min(Math.max(parsedLimit, 1), 100);

  const blurSecret = config.security.locationBlurSecret;

  let query = db('activities')
    .join('users', 'activities.host_id', '=', 'users.id')
    .select(
      'activities.id',
      'activities.host_id',
      'activities.title',
      'activities.description',
      'activities.category',
      'activities.venue_name',
      'activities.venue_locality',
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
      'users.identity_tier as host_identity_tier',
      'users.completed_activities_count as host_completed_activities_count',
    );

  if (filters.latitude && filters.longitude) {
    query = query.select(
      db.raw(`ST_DistanceSphere(location_point::geometry, ST_SetSRID(ST_MakePoint(?, ?), 4326)) as distance`, [
        filters.longitude,
        filters.latitude,
      ]),
    );
  }

  // Filter Group-Scoped Activities (Privacy & Scoping)
  if (filters.current_user_id) {
    query = query.where((builder) => {
      builder.whereNull('activities.group_id').orWhereIn('activities.group_id', function () {
        this.select('group_id')
          .from('group_memberships')
          .where({ user_id: filters.current_user_id });
      });
    });
  } else {
    query = query.whereNull('activities.group_id');
  }

  query = query
    .whereNull('activities.deleted_at')
    .orderBy('activities.is_urgent', 'desc')
    .orderBy('activities.start_time', 'asc')
    .orderBy('activities.id', 'asc')
    .limit(limit);

  if (filters.is_urgent !== undefined) {
    query = query.where({ 'activities.is_urgent': filters.is_urgent });
  }

  if (filters.starting_soon) {
    const next24h = new Date(Date.now() + 24 * 60 * 60 * 1000);
    query = query
      .where('activities.start_time', '<=', next24h)
      .where('activities.start_time', '>', new Date());
  }

  if (filters.beginner_friendly) {
    query = query.where({ 'activities.is_beginner_friendly': true });
  }

  if (filters.verified_host) {
    query = query.where('users.identity_tier', '>=', 2);
  }

  if (filters.high_trust) {
    query = query.where('users.reliability_score', '>=', 80);
  }

  if (filters.new_activities) {
    const last48h = new Date(Date.now() - 48 * 60 * 60 * 1000);
    query = query.where('activities.created_at', '>=', last48h);
  }

  if (filters.group_id) {
    query = query.where({ 'activities.group_id': filters.group_id });
  }

  if (filters.category) {
    query = query.where({ 'activities.category': filters.category });
  }

  if (filters.query) {
    const searchTerm = `%${filters.query.toLowerCase()}%`;
    query = query.where((builder) => {
      builder
        .whereRaw('LOWER(activities.title) LIKE ?', [searchTerm])
        .orWhereRaw('LOWER(activities.description) LIKE ?', [searchTerm]);
    });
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
      db.raw(`ST_DistanceSphere(location_point::geometry, ST_SetSRID(ST_MakePoint(?, ?), 4326)) <= ?`, [
        filters.longitude,
        filters.latitude,
        filters.distance_meters,
      ]),
    );
  }

  if (filters.cursor) {
    const [cursorTime, cursorId] = Buffer.from(filters.cursor, 'base64').toString().split('|');
    query = query.where((builder) => {
      builder.where('activities.start_time', '>', cursorTime).orWhere((inner) => {
        inner
          .where('activities.start_time', '=', cursorTime)
          .andWhere('activities.id', '>', cursorId);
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
