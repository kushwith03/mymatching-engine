export type ActivityStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'OPEN'
  | 'FULL'
  | 'ONGOING'
  | 'COMPLETED'
  | 'CANCELLED';
export type ActivityCategory =
  | 'SPORTS'
  | 'SOCIAL'
  | 'PARTY'
  | 'ENTERTAINMENT'
  | 'TRAVEL'
  | 'LIFESTYLE'
  | 'INDOOR'
  | 'OUTDOOR'; // Keeping old ones for typesafety during overlap

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface Activity extends Record<string, any> {
  id: string;
  host_id: string;
  host_display_name?: string;
  host_reliability_score?: number;
  host_completed_activities_count?: number;
  title: string;
  description: string | null;
  category: ActivityCategory;
  sub_category: string | null;
  venue_name: string | null;
  venue_locality: string | null;
  location_point: { x: number; y: number } | string; // knex returns as string or object depending on driver
  start_time: Date;
  end_time: Date;
  max_participants: number;
  approved_count: number;
  waitlist_count: number;
  status: ActivityStatus;
  min_identity_tier: number;
  min_reputation_tier: string | null;
  is_urgent: boolean;
  urgent_at: Date | null;
  last_urgent_at: Date | null;
  is_beginner_friendly: boolean;
  urgent_toggle_count: number;
  group_id: string | null;
  club_id: string | null;
  min_trust_score: number | null;
  recurrence_pattern: string | null;
  check_in_pin: string | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

export const VALID_TRANSITIONS: Record<ActivityStatus, ActivityStatus[]> = {
  DRAFT: ['PUBLISHED', 'OPEN', 'CANCELLED'],
  PUBLISHED: ['FULL', 'ONGOING', 'CANCELLED'],
  OPEN: ['FULL', 'ONGOING', 'CANCELLED'], // keeping for legacy fallback
  FULL: ['PUBLISHED', 'OPEN', 'ONGOING', 'CANCELLED'],
  ONGOING: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};
