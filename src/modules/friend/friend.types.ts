export type FriendshipStatus = 'PENDING' | 'ACCEPTED' | 'BLOCKED';

export interface Friendship {
  id: string;
  user_id_1: string;
  user_id_2: string;
  status: FriendshipStatus;
  action_user_id: string;
  created_at: Date;
  updated_at: Date;
}

export interface FriendProfile {
  user_id: string;
  display_name: string;
  username: string;
  profile_photo_url: string | null;
  reliability_score: number;
  identity_tier: number;
  status: FriendshipStatus;
  created_at: Date;
}
