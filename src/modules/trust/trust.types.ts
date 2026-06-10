export enum TrustEventType {
  ACCOUNT_CREATED = 'ACCOUNT_CREATED',
  ACTIVITY_COMPLETED = 'ACTIVITY_COMPLETED',
  HOSTED_ACTIVITY_COMPLETED = 'HOSTED_ACTIVITY_COMPLETED',
  LATE_CANCELLATION = 'LATE_CANCELLATION',
  NO_SHOW = 'NO_SHOW',
  MANUAL_ADJUSTMENT = 'MANUAL_ADJUSTMENT',
  ATTENDANCE_CONFIRMED = 'ATTENDANCE_CONFIRMED',
}

export enum TrustTier {
  NEW_MEMBER = 'NEW_MEMBER',
  RELIABLE_MEMBER = 'RELIABLE_MEMBER',
  TRUSTED_MEMBER = 'TRUSTED_MEMBER',
  ELITE_MEMBER = 'ELITE_MEMBER',
}

export const TRUST_CONFIG = {
  DEFAULT_SCORE: 4.0, // New users start here
  TIERS: {
    [TrustTier.NEW_MEMBER]: { minActivities: 0, minScore: 0 },
    [TrustTier.RELIABLE_MEMBER]: { minActivities: 3, minScore: 4.0 },
    [TrustTier.TRUSTED_MEMBER]: { minActivities: 10, minScore: 4.5 },
    [TrustTier.ELITE_MEMBER]: { minActivities: 25, minScore: 4.8 },
  },
  POINTS: {
    [TrustEventType.ACTIVITY_COMPLETED]: 0.1,
    [TrustEventType.HOSTED_ACTIVITY_COMPLETED]: 0.15,
    [TrustEventType.LATE_CANCELLATION]: -0.5,
    [TrustEventType.NO_SHOW]: -1.0,
    [TrustEventType.ATTENDANCE_CONFIRMED]: 0.05,
  }
};

export interface TrustHistoryEntry {
  id: string;
  user_id: string;
  event_type: TrustEventType;
  points_delta: number;
  previous_score: number;
  new_score: number;
  reason: string | null;
  metadata: any;
  created_at: Date;
}

export interface UserTrustProfile {
  reliability_score: number;
  tier: TrustTier;
  completed_activities_count: number;
  no_show_count: number;
  late_cancel_count: number;
  attendance_rate: number; // Placeholder/Calculated
}
