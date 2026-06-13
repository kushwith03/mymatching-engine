export interface ActivityMessage {
  id: string;
  activity_id: string;
  user_id: string;
  content: string;
  is_pinned: boolean;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
  // Joined fields
  display_name?: string;
  username?: string;
  profile_photo_url?: string | null;
}

export interface CreateMessageDTO {
  activity_id: string;
  user_id: string;
  content: string;
}
