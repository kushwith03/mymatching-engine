import { ActivityCategory } from '../activity/activity.types.js';

export interface Club {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: ActivityCategory;
  city: string;
  cover_image_url: string | null;
  logo_url: string | null;
  owner_id: string | null;
  is_private: boolean;
  is_verified: boolean;
  rules: string | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

export type ClubRole = 'OWNER' | 'ADMIN' | 'MEMBER';
export type ClubMemberStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'BANNED';

export interface ClubMember {
  club_id: string;
  user_id: string;
  role: ClubRole;
  status: ClubMemberStatus;
  joined_at: Date;
}

export interface ClubFeedPost {
  id: string;
  club_id: string;
  author_id: string;
  content: string;
  image_url: string | null;
  is_announcement: boolean;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

export interface CreateClubPayload {
  name: string;
  description: string;
  category: ActivityCategory;
  city: string;
  is_private?: boolean;
  rules?: string;
  cover_image_url?: string;
  logo_url?: string;
}

export interface UpdateClubPayload {
  name?: string;
  description?: string;
  category?: ActivityCategory;
  city?: string;
  is_private?: boolean;
  rules?: string;
  cover_image_url?: string;
  logo_url?: string;
}

export interface CreateClubFeedPostPayload {
  content: string;
  image_url?: string;
  is_announcement?: boolean;
}
