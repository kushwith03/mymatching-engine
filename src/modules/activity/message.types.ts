export interface ActivityMessage {
  id: string;
  room_id: string;
  activity_id: string;
  user_id: string;
  content: string;
  is_pinned: boolean;
  reply_to_id?: string | null;
  created_at: Date;
  updated_at: Date;
  deleted_at?: Date | null;
  // Joined fields
  display_name?: string;
  username?: string;
  profile_photo_url?: string | null;
  reply_to_content?: string | null;
  reply_to_display_name?: string | null;
}

export interface CreateMessageDTO {
  room_id: string;
  user_id: string;
  content: string;
  reply_to_id?: string | null;
}
