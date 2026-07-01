export type DatingGender = 'MALE' | 'FEMALE' | 'NON_BINARY' | 'OTHER';

export type MatchStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'COMMITTED'
  | 'COMPLETED'
  | 'CANCELLED';

export type ChallengeStageStatus = 'LOCKED' | 'UNLOCKED' | 'COMPLETED';

export type ChallengeCategory =
  | 'COFFEE'
  | 'LUNCH'
  | 'DINNER'
  | 'MOVIE'
  | 'WALK'
  | 'STUDY'
  | 'GAMING'
  | 'MUSEUM'
  | 'CAFE_WORK'
  | 'RANDOM';

export type ChallengeStatus =
  | 'INVITATION_PENDING'
  | 'ACTIVE'
  | 'IN_PROGRESS'
  | 'DECLINED'
  | 'EXPIRED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EMERGENCY_CANCELLED';

export type RevealStage = 'BLUR_20' | 'BLUR_50' | 'REVEAL_100';

export const DATING_TRUST_CONFIG = {
  MIN_SCORE_BASIC: 0.0, // Available immediately after verification
  MIN_SCORE_MYSTERY: 4.0, // Available after reaching a reasonable Trust Level
  MIN_SCORE_PRIORITY: 4.5, // Higher Trust Levels
  MIN_SCORE_UNLIMITED_DAILY: 4.8, // High Trust Levels
  MIN_SCORE_PREMIUM_BADGE: 4.9, // Highest Trust Levels
};

export interface DatingProfile {
  id: string;
  user_id: string;
  bio: string | null;
  gender: DatingGender;
  interested_in: DatingGender[];
  min_age_preference: number;
  max_age_preference: number;
  max_distance_km: number;
  is_mystery_opt_in: boolean;
  min_required_rs: number;
  created_at: Date;
  updated_at: Date;
}

export interface DatingMatch {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: MatchStatus;
  is_mystery: boolean;
  scheduled_at: Date | null;
  venue_name: string | null;
  venue_location?: { x: number; y: number } | string | null;
  created_at: Date;
  updated_at: Date;
}

export interface MysteryChallenge {
  id: string;
  match_id: string;
  title: string;
  curator_notes: string | null;
  total_stages: number;
  current_stage: number;
  is_completed: boolean;
  created_at: Date;
  category: ChallengeCategory;
  sender_accepted: boolean;
  receiver_accepted: boolean;
  status: ChallengeStatus;
  expires_at: Date | null;
  reveal_stage: RevealStage;
  venue_confirmed_at: Date | null;
  venue_lat?: number | null;
  venue_lng?: number | null;
  venue_name?: string | null;
  scheduled_at?: Date | null;
  sender_arrived_at?: Date | null;
  receiver_arrived_at?: Date | null;
  sender_is_late?: boolean;
  receiver_is_late?: boolean;
  started_at?: Date | null;
  completed_at?: Date | null;
}

export interface ChallengeStage {
  id: string;
  challenge_id: string;
  stage_number: number;
  title: string;
  hint_description: string;
  secret_location?: { x: number; y: number } | string;
  unlock_time: Date | null;
  status: ChallengeStageStatus;
  completed_at: Date | null;
}

// DTOs for Creating and Updating Entities
export interface CreateDatingProfileDTO {
  user_id: string;
  bio?: string;
  gender: DatingGender;
  interested_in: DatingGender[];
  min_age_preference?: number;
  max_age_preference?: number;
  max_distance_km?: number;
  is_mystery_opt_in?: boolean;
  min_required_rs?: number;
  community_guidelines_accepted: boolean;
  age_confirmed: boolean;
}

export interface UpdateDatingProfileDTO {
  bio?: string;
  gender?: DatingGender;
  interested_in?: DatingGender[];
  min_age_preference?: number;
  max_age_preference?: number;
  max_distance_km?: number;
  is_mystery_opt_in?: boolean;
  min_required_rs?: number;
}

export interface CreateMatchRequestDTO {
  sender_id: string;
  receiver_id: string;
  is_mystery?: boolean;
  scheduled_at?: string | Date;
  venue_name?: string;
  latitude?: number;
  longitude?: number;
}

export interface CandidateDiscoveryQueryDTO {
  user_id: string;
  latitude?: number;
  longitude?: number;
  limit?: number;
  offset?: number;
}

export interface InitiateMysteryChallengeDTO {
  category: ChallengeCategory;
  latitude: number;
  longitude: number;
  min_age_preference?: number;
  max_age_preference?: number;
  max_distance_km?: number;
  min_required_rs?: number;
}

export interface RespondMysteryChallengeDTO {
  action: 'ACCEPT' | 'DECLINE';
}

export interface UserEmergencyContact {
  id: string;
  user_id: string;
  name: string;
  phone: string;
  relationship: string;
  created_at: Date;
}

export interface AddEmergencyContactDTO {
  name: string;
  phone: string;
  relationship: string;
}

export interface TriggerSosDTO {
  challenge_id?: string;
  latitude?: number;
  longitude?: number;
  reason?: string;
}

export interface SubmitChallengeRatingDTO {
  ratee_id: string;
  safety_rating: number; // 1-5
  trust_rating: number; // 1-5
  comments?: string;
}

export interface CancelChallengeDTO {
  reason: string;
}

export interface SafetyIncident {
  id: string;
  user_id: string;
  target_user_id?: string;
  challenge_id?: string;
  type: 'SOS' | 'FAKE_CHECKIN' | 'LOW_SAFETY' | 'REPORT';
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'NEW' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  details?: any;
  created_at: Date;
  updated_at: Date;
}
