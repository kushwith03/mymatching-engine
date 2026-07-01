import db from '../../database/knex.js';
import { ActivityStatus } from './activity.types.js';
import { config } from '../../config/index.js';
import { applyKeysetPagination } from './utils/activity.pagination.js';
import { applyActivityFilters, applyActivitySorting } from './utils/activity.filters.js';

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
      db.raw(
        `ST_DistanceSphere(location_point::geometry, ST_SetSRID(ST_MakePoint(?, ?), 4326)) as distance`,
        [filters.longitude, filters.latitude],
      ),
    );
  }

  // Apply filters
  query = applyActivityFilters(query, filters, db);

  // Apply sorting
  query = applyActivitySorting(query, filters);
  query = query.orderBy('activities.id', 'asc').limit(limit);

  // Apply pagination
  let offset = 0;
  if (filters.cursor) {
    try {
      const decodedStr = Buffer.from(filters.cursor, 'base64').toString();
      if (decodedStr.includes('|')) {
        applyKeysetPagination(query, decodedStr);
      } else if (!isNaN(Number(decodedStr))) {
        offset = Number(decodedStr);
        query = query.offset(offset);
      }
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (e) {
      // ignore invalid cursor
    }
  }

  const activities = await query;

  let nextCursor = null;
  if (activities.length === limit) {
    const last = activities[activities.length - 1];
    if (!filters.sort_by) {
      nextCursor = Buffer.from(
        `default|${last.is_urgent}|${last.start_time.toISOString()}|${last.id}`,
      ).toString('base64');
    } else if (filters.sort_by === 'trending') {
      nextCursor = Buffer.from(
        `trending|${last.is_urgent}|${last.approved_count}|${last.created_at.toISOString()}|${last.id}`,
      ).toString('base64');
    } else if (filters.sort_by === 'newest') {
      nextCursor = Buffer.from(`newest|${last.created_at.toISOString()}|${last.id}`).toString(
        'base64',
      );
    } else if (filters.sort_by === 'popular') {
      nextCursor = Buffer.from(`popular|${last.approved_count}|${last.id}`).toString('base64');
    } else {
      nextCursor = Buffer.from((offset + limit).toString()).toString('base64');
    }
  }

  return { activities, nextCursor };
};
