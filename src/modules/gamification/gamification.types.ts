export interface GamificationProfile {
  user_id: string;
  level: number;
  xp: number;
  current_streak: number;
  longest_streak: number;
  last_activity_date: Date | null;
  is_elite: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface UserBadge {
  id: string;
  user_id: string;
  badge_type: string;
  name: string;
  description: string | null;
  earned_at: Date;
}
