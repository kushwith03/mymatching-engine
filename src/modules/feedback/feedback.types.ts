export enum FeedbackCategory {
  BUG = 'BUG',
  FEATURE_REQUEST = 'FEATURE_REQUEST',
  SAFETY = 'SAFETY',
  ACCOUNT = 'ACCOUNT',
  OTHER = 'OTHER',
}

export enum FeedbackStatus {
  NEW = 'NEW',
  REVIEWED = 'REVIEWED',
  RESOLVED = 'RESOLVED',
}

export enum FeedbackPriority {
  LOW = 'LOW',
  NORMAL = 'NORMAL',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export interface FeedbackContext {
  pageUrl: string;
  userAgent: string;
  appVersion: string;
}

export interface Feedback {
  id: string;
  user_id: string | null;
  category: FeedbackCategory;
  message: string;
  status: FeedbackStatus;
  priority: FeedbackPriority;
  context: FeedbackContext;
  created_at: Date;
  updated_at: Date;
}

export interface CreateFeedbackDTO {
  category: FeedbackCategory;
  message: string;
  context: FeedbackContext;
}
