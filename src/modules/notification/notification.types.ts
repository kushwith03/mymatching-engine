export enum NotificationType {
  JOIN_REQUEST = 'JOIN_REQUEST',
  JOIN_APPROVED = 'JOIN_APPROVED',
  JOIN_REJECTED = 'JOIN_REJECTED',
  WAITLIST_PROMOTED = 'WAITLIST_PROMOTED',
  REVIEW_RECEIVED = 'REVIEW_RECEIVED',
  IDENTITY_VERIFIED = 'IDENTITY_VERIFIED',
  ACCOUNT_RESTRICTED = 'ACCOUNT_RESTRICTED',
  ACTIVITY_REMINDER = 'ACTIVITY_REMINDER',
  COORDINATION_UPDATE = 'COORDINATION_UPDATE',
  FRIEND_REQUEST = 'FRIEND_REQUEST',
  FRIEND_ACCEPTED = 'FRIEND_ACCEPTED',
  SYSTEM_ALERT = 'SYSTEM_ALERT',
  CLUB_JOIN_REQUEST = 'CLUB_JOIN_REQUEST',
  CLUB_JOIN_APPROVED = 'CLUB_JOIN_APPROVED',
  CLUB_ANNOUNCEMENT = 'CLUB_ANNOUNCEMENT',
  ACTIVITY_CANCELLED = 'ACTIVITY_CANCELLED',
  NEW_ACTIVITY_CREATED = 'NEW_ACTIVITY_CREATED',
  DATING_MESSAGE = 'DATING_MESSAGE',
}

export interface Notification {
  id: string;
  recipient_id: string;
  actor_id: string | null;
  activity_id: string | null;
  type: NotificationType;
  title: string;
  body: string;
  is_read: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata: any;
  created_at: Date;
  deleted_at: Date | null;
}

export interface CreateNotificationDTO {
  recipient_id: string;
  actor_id?: string | null;
  activity_id?: string | null;
  type: NotificationType;
  title: string;
  body: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata?: any;
}
