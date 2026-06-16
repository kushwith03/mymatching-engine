export type ParticipationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'WAITLISTED' | 'CANCELLED' | 'EXPIRED';

export interface Participation {
  id: string;
  activity_id: string;
  user_id: string;
  status: ParticipationStatus;
  message: string | null;
  responded_at: Date | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

export const PARTICIPATION_VALID_TRANSITIONS: Record<ParticipationStatus, ParticipationStatus[]> = {
  PENDING: ['APPROVED', 'REJECTED', 'WAITLISTED', 'CANCELLED', 'EXPIRED'],
  APPROVED: ['WAITLISTED', 'CANCELLED'],
  WAITLISTED: ['APPROVED', 'REJECTED', 'CANCELLED', 'EXPIRED'],
  REJECTED: ['PENDING'], // Re-requesting?
  CANCELLED: ['PENDING'],
  EXPIRED: [],
};
