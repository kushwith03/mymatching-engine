export interface Group {
  id: string;
  name: string;
  description: string | null;
  avatar_url: string | null;
  owner_id: string | null;
  is_private: boolean;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

export type GroupRole = 'OWNER' | 'ADMIN' | 'MEMBER';

export interface GroupMembership {
  group_id: string;
  user_id: string;
  role: GroupRole;
  joined_at: Date;
}

export interface CreateGroupDTO {
  name: string;
  description?: string;
  avatar_url?: string;
  is_private?: boolean;
}

export interface UpdateGroupDTO {
  name?: string;
  description?: string;
  avatar_url?: string;
  is_private?: boolean;
}
