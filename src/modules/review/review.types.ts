export enum ReviewType {
  HOST_REVIEWING_PARTICIPANT = 'HOST_REVIEWING_PARTICIPANT',
  PARTICIPANT_REVIEWING_HOST = 'PARTICIPANT_REVIEWING_HOST',
}

export interface Review {
  id: string;
  activity_id: string;
  reviewer_id: string;
  reviewee_id: string;
  review_type: ReviewType;
  rating: number;
  comment: string | null;
  is_visible: boolean;
  submitted_at: Date;
  visible_at: Date | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

export const REVIEW_CONFIG = {
  VISIBILITY_TIMEOUT_HOURS: 48,
};
