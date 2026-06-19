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
  sub_category?: string;
  sort_by?: string;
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
      'activities.sub_category',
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

  query = query.whereNull('activities.deleted_at');

  // Affinity & Sorting Logic
  if (filters.sort_by === 'recommended') {
     let interestsStr = '';
     if (filters.current_user_id) {
       const currentUser = await db('users').select('interests').where({ id: filters.current_user_id }).first();
       if (currentUser?.interests && currentUser.interests.length > 0) {
          interestsStr = currentUser.interests.map((i: string) => `'${i.toUpperCase()}'`).join(',');
       }
     }
     
     const interestScore = interestsStr ? `(CASE WHEN activities.category IN (${interestsStr}) THEN 50 ELSE 0 END)` : `0`;
     const distanceScore = (filters.latitude && filters.longitude) ? `(CASE WHEN ST_DistanceSphere(location_point::geometry, ST_SetSRID(ST_MakePoint(${filters.longitude}, ${filters.latitude}), 4326)) IS NOT NULL THEN GREATEST(20 - (ST_DistanceSphere(location_point::geometry, ST_SetSRID(ST_MakePoint(${filters.longitude}, ${filters.latitude}), 4326)) / 1000), 0) ELSE 0 END)` : `0`;
     const popScore = `LEAST(activities.approved_count * 2 + activities.waitlist_count, 15)`;
     const freshScore = `(CASE WHEN activities.created_at >= NOW() - INTERVAL '48 hours' THEN 10 ELSE 0 END)`;
     const relScore = `users.reliability_score`;
     
     query = query.orderByRaw(`(${interestScore} + ${distanceScore} + ${popScore} + ${freshScore} + COALESCE(${relScore}, 0)) DESC`);
  } else if (filters.sort_by === 'trending') {
     const popScore = `(activities.approved_count * 2 + activities.waitlist_count) * 2`;
     const freshScore = `(CASE WHEN activities.created_at >= NOW() - INTERVAL '72 hours' THEN 30 ELSE 0 END)`;
     const urgentScore = `(CASE WHEN activities.is_urgent = true THEN 20 ELSE 0 END)`;
     
     query = query.orderByRaw(`(${popScore} + ${freshScore} + ${urgentScore}) DESC`);
  } else if (filters.sort_by === 'newest') {
    query = query.orderBy('activities.created_at', 'desc');
  } else if (filters.sort_by === 'popular') {
    query = query.orderByRaw('(activities.approved_count + activities.waitlist_count) desc');
  } else if (filters.sort_by === 'distance' && filters.latitude && filters.longitude) {
    query = query.orderBy('distance', 'asc');
  } else {
    // Default sort - keep affinity for backward compatibility
    if (filters.current_user_id && filters.sort_by !== 'newest' && filters.sort_by !== 'popular' && filters.sort_by !== 'distance') {
      const currentUser = await db('users').select('interests').where({ id: filters.current_user_id }).first();
      if (currentUser?.interests && currentUser.interests.length > 0) {
         const interestsStr = currentUser.interests.map((i: string) => `'${i.toUpperCase()}'`).join(',');
         query = query.orderByRaw(`CASE WHEN activities.category IN (${interestsStr}) THEN 1 ELSE 0 END DESC`);
      }
    }
    query = query.orderBy('activities.is_urgent', 'desc').orderBy('activities.start_time', 'asc');
  }

  query = query.orderBy('activities.id', 'asc').limit(limit);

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

  if (filters.sub_category) {
    query = query.where({ 'activities.sub_category': filters.sub_category });
  }

  if (filters.query) {
    const searchTerm = `%${filters.query.toLowerCase()}%`;
    query = query.where((builder) => {
      builder
        .whereRaw('LOWER(activities.title) LIKE ?', [searchTerm])
        .orWhereRaw('LOWER(activities.category) LIKE ?', [searchTerm])
        .orWhereRaw('LOWER(activities.sub_category) LIKE ?', [searchTerm])
        .orWhereRaw('LOWER(activities.description) LIKE ?', [searchTerm])
        .orWhereRaw('LOWER(activities.venue_name) LIKE ?', [searchTerm])
        .orWhereRaw('LOWER(activities.venue_locality) LIKE ?', [searchTerm]);
    });
  }

  if (filters.status) {
    query = query.where({ 'activities.status': filters.status });
  } else {
    query = query.whereIn('activities.status', ['OPEN', 'PUBLISHED', 'FULL', 'ONGOING']);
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

  let offset = 0;
  if (filters.cursor) {
    const decoded = Buffer.from(filters.cursor, 'base64').toString();
    if (!isNaN(Number(decoded))) {
      offset = Number(decoded);
      query = query.offset(offset);
    }
  }

  const activities = await query;

  let nextCursor = null;
  if (activities.length === limit) {
    nextCursor = Buffer.from((offset + limit).toString()).toString('base64');
  }

  return { activities, nextCursor };
};
