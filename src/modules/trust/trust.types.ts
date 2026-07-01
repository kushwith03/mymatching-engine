export enum TrustEventType {
  ACCOUNT_CREATED = 'ACCOUNT_CREATED',
  ACTIVITY_COMPLETED = 'ACTIVITY_COMPLETED',
  HOSTED_ACTIVITY_COMPLETED = 'HOSTED_ACTIVITY_COMPLETED',
  LATE_CANCELLATION = 'LATE_CANCELLATION',
  NO_SHOW = 'NO_SHOW',
  MANUAL_ADJUSTMENT = 'MANUAL_ADJUSTMENT',
  ATTENDANCE_CONFIRMED = 'ATTENDANCE_CONFIRMED',
  CHAT_SPAM = 'CHAT_SPAM',
  CHAT_ABUSE = 'CHAT_ABUSE',
  CHAT_REPORTED = 'CHAT_REPORTED',
  CHAT_MODERATED = 'CHAT_MODERATED',
  HOST_GHOSTED = 'HOST_GHOSTED',
}

export enum TrustTier {
  NEW_MEMBER = 'NEW_MEMBER',
  RELIABLE_MEMBER = 'RELIABLE_MEMBER',
  TRUSTED_MEMBER = 'TRUSTED_MEMBER',
  ELITE_MEMBER = 'ELITE_MEMBER',
}

export enum IdentityTier {
  GOOGLE_VERIFIED = 0,
  PHONE_VERIFIED = 1,
  GOV_ID_VERIFIED = 2,
}

export enum AttendanceOutcome {
  ATTENDED = 'ATTENDED',
  NO_SHOW = 'NO_SHOW',
  CANCELLED_EARLY = 'CANCELLED_EARLY',
  CANCELLED_LATE = 'CANCELLED_LATE',
}

export enum RestrictionType {
  NO_SHOW_BAN = 'NO_SHOW_BAN',
  REPUTATION_RESTRICTION = 'REPUTATION_RESTRICTION',
}

export const TRUST_CONFIG = {
  DEFAULT_SCORE: 4.0,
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
    [TrustEventType.CHAT_SPAM]: -0.2,
    [TrustEventType.CHAT_ABUSE]: -2.0,
    [TrustEventType.CHAT_REPORTED]: 0.0,
    [TrustEventType.CHAT_MODERATED]: -0.5,
    [TrustEventType.HOST_GHOSTED]: -0.2,
  },
  CANCELLATION_THRESHOLD_HOURS: 2, // 2 hours before start
  NO_SHOW_BAN_DURATION_HOURS: 24, // 24 hours
};

export interface TrustHistoryEntry {
  id: string;
  user_id: string;
  event_type: TrustEventType;
  points_delta: number;
  previous_score: number;
  new_score: number;
  reason: string | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata: any;
  created_at: Date;
}

export interface UserTrustProfile {
  id: string;
  reliability_score: number;
  tier: TrustTier;
  completed_activities_count: number;
  no_show_count: number;
  late_cancel_count: number;
  attendance_rate: number; // Placeholder/Calculated
  identity_tier: number;
}
