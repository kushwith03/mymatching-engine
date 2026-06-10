import db from '../../database/knex.js';
import { TrustEventType, TrustTier, TRUST_CONFIG, UserTrustProfile } from './trust.types.js';

export const calculateTier = (score: number, activitiesCount: number): TrustTier => {
  if (activitiesCount >= TRUST_CONFIG.TIERS[TrustTier.ELITE_MEMBER].minActivities && score >= TRUST_CONFIG.TIERS[TrustTier.ELITE_MEMBER].minScore) {
    return TrustTier.ELITE_MEMBER;
  }
  if (activitiesCount >= TRUST_CONFIG.TIERS[TrustTier.TRUSTED_MEMBER].minActivities && score >= TRUST_CONFIG.TIERS[TrustTier.TRUSTED_MEMBER].minScore) {
    return TrustTier.TRUSTED_MEMBER;
  }
  if (activitiesCount >= TRUST_CONFIG.TIERS[TrustTier.RELIABLE_MEMBER].minActivities && score >= TRUST_CONFIG.TIERS[TrustTier.RELIABLE_MEMBER].minScore) {
    return TrustTier.RELIABLE_MEMBER;
  }
  return TrustTier.NEW_MEMBER;
};

export const logTrustEvent = async (params: {
  user_id: string;
  event_type: TrustEventType;
  points_delta: number;
  reason?: string;
  metadata?: any;
  trx?: any;
}) => {
  const connection = params.trx || db;
  
  // Lock user record for update
  const user = await connection('users')
    .where({ id: params.user_id })
    .forUpdate()
    .first();
    
  if (!user) throw new Error('User not found');

  const previousScore = parseFloat(user.reliability_score || TRUST_CONFIG.DEFAULT_SCORE);
  const newScore = Math.min(5.0, Math.max(0.0, previousScore + params.points_delta));

  await connection('trust_history').insert({
    user_id: params.user_id,
    event_type: params.event_type,
    points_delta: params.points_delta,
    previous_score: previousScore,
    new_score: newScore,
    reason: params.reason,
    metadata: params.metadata ? JSON.stringify(params.metadata) : null,
  });

  await connection('users').where({ id: params.user_id }).update({
    reliability_score: newScore,
    updated_at: new Date(),
  });

  return newScore;
};

export const getTrustProfile = async (userId: string): Promise<UserTrustProfile> => {
  const user = await db('users').where({ id: userId }).first();
  if (!user) throw new Error('User not found');

  const score = parseFloat(user.reliability_score || TRUST_CONFIG.DEFAULT_SCORE);
  const activitiesCount = parseInt(user.completed_activities_count);
  
  const attendanceRate = activitiesCount > 0 
    ? (activitiesCount / (activitiesCount + parseInt(user.no_show_count))) * 100 
    : 100;

  return {
    reliability_score: score,
    tier: calculateTier(score, activitiesCount),
    completed_activities_count: activitiesCount,
    no_show_count: parseInt(user.no_show_count),
    late_cancel_count: parseInt(user.late_cancel_count),
    attendance_rate: Math.round(attendanceRate),
  };
};

export const getTrustHistory = async (userId: string, limit = 50) => {
  return await db('trust_history')
    .where({ user_id: userId })
    .orderBy('created_at', 'desc')
    .limit(limit);
};
