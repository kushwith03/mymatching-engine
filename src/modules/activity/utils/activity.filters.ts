import { Knex } from 'knex';
import { ActivityFilters } from '../activity.query.service.js';

export const applyActivityFilters = (query: Knex.QueryBuilder, filters: ActivityFilters, db: Knex) => {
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

  return query;
};

export const applyActivitySorting = (query: Knex.QueryBuilder, filters: ActivityFilters) => {
  if (filters.sort_by === 'recommended') {
     if (filters.latitude && filters.longitude) {
       query = query.orderBy('distance', 'asc');
     }
     query = query.orderBy('activities.approved_count', 'desc')
                  .orderBy('activities.created_at', 'desc');
  } else if (filters.sort_by === 'trending') {
     query = query.orderBy('activities.is_urgent', 'desc')
                  .orderBy('activities.approved_count', 'desc')
                  .orderBy('activities.created_at', 'desc');
  } else if (filters.sort_by === 'newest') {
    query = query.orderBy('activities.created_at', 'desc');
  } else if (filters.sort_by === 'popular') {
    query = query.orderBy('activities.approved_count', 'desc');
  } else if (filters.sort_by === 'distance' && filters.latitude && filters.longitude) {
    query = query.orderBy('distance', 'asc');
  } else {
    // Default sort
    query = query.orderBy('activities.is_urgent', 'desc').orderBy('activities.start_time', 'asc');
  }
  return query;
};
