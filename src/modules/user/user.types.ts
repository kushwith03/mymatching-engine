export interface UserReport {
  id: string;
  reporter_id: string;
  reported_user_id: string;
  activity_id: string | null;
  category: string;
  reason: string;
  status: string;
  created_at: Date;
  updated_at: Date;
}

export interface UserBlock {
  id: string;
  user_id: string;
  blocked_user_id: string;
  created_at: Date;
}

export interface CreateReportDTO {
  reported_user_id: string;
  activity_id?: string;
  category: 'HARASSMENT' | 'SPAM' | 'SAFETY' | 'NO_SHOW' | 'OTHER';
  reason: string;
}

export interface CreateBlockDTO {
  blocked_user_id: string;
}

export interface UpdateUniversalProfileDTO {
  display_name?: string;
  profile_photo_url?: string | null;
  city?: string;
  bio?: string | null;
  gender?: string;
  interests?: string[];
  languages?: string[];
}

export interface UpdateIntentsDTO {
  active_intents?: string[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  connection_preferences?: Record<string, any>;
}
