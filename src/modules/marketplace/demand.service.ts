import db from '../../database/knex.js';

interface RegisterDemandParams {
  userId?: string;
  anonymousSessionId?: string;
  category: string;
  lat: number;
  lng: number;
  radiusKm: number;
}

class DemandService {
  async registerDemand(params: RegisterDemandParams) {
    if (!params.userId && !params.anonymousSessionId) {
      throw new Error('Must provide either userId or anonymousSessionId');
    }

    // Insert or ignore on conflict to prevent duplicate spam
    await db.raw(
      `
      INSERT INTO demand_signals (
        user_id, anonymous_session_id, category, lat, lng, location, radius_km
      ) VALUES (
        :userId, :anonymousSessionId, :category, :lat, :lng, ST_SetSRID(ST_MakePoint(:lng, :lat), 4326), :radiusKm
      )
      ON CONFLICT (user_id, anonymous_session_id, category) DO UPDATE
      SET 
        lat = EXCLUDED.lat,
        lng = EXCLUDED.lng,
        location = EXCLUDED.location,
        radius_km = EXCLUDED.radius_km,
        created_at = NOW()
      `,
      {
        userId: params.userId || null,
        anonymousSessionId: params.anonymousSessionId || null,
        category: params.category,
        lat: params.lat,
        lng: params.lng,
        radiusKm: params.radiusKm,
      }
    );
  }

  async getDemandSignals() {
    const volume = await db('demand_signals').count('* as count').first();
    
    const topCategories = await db('demand_signals')
      .select('category')
      .count('* as count')
      .groupBy('category')
      .orderBy('count', 'desc')
      .limit(5);

    const recentSignals = await db('demand_signals')
      .select('id', 'category', 'lat', 'lng', 'radius_km', 'created_at')
      .orderBy('created_at', 'desc')
      .limit(50);

    return {
      volume: volume?.count || 0,
      topCategories,
      recentSignals
    };
  }
}

export const demandService = new DemandService();
