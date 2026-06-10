import db from '../../database/knex.js';
import { Participation, ParticipationStatus, PARTICIPATION_VALID_TRANSITIONS } from './participation.types.js';
import * as activityService from '../activity/activity.service.js';
import * as attendanceService from '../attendance/attendance.service.js';
import * as trustOutcomeService from '../trust/trust.outcome.service.js';
import * as restrictionService from '../trust/trust.restriction.service.js';

export interface JoinRequestDTO {
  activity_id: string;
  user_id: string;
  message?: string;
}

export const createJoinRequest = async (data: JoinRequestDTO): Promise<Participation> => {
  // Check for active restrictions (CRITICAL FIX)
  const restrictions = await restrictionService.getActiveRestrictions(data.user_id);
  if (restrictions.length > 0) {
    throw new Error(`Account Restricted: ${restrictions[0].reason}`);
  }

  return await db.transaction(async (trx) => {
    const activity = await activityService.findById(data.activity_id);
    if (!activity) throw new Error('Activity not found');
    if (activity.host_id === data.user_id) throw new Error('Hosts cannot join their own activities');
    if (['CANCELLED', 'COMPLETED'].includes(activity.status)) {
      throw new Error(`Cannot join an activity that is ${activity.status.toLowerCase()}`);
    }

    const existing = await trx('activity_participants')
      .where({ activity_id: data.activity_id, user_id: data.user_id })
      .first();

    if (existing && existing.status !== 'CANCELLED' && existing.status !== 'REJECTED') {
      throw new Error('You have already requested to join this activity');
    }

    let status: ParticipationStatus = 'PENDING';
    
    // If activity is full, auto-waitlist
    if (activity.approved_count >= activity.max_participants) {
      status = 'WAITLISTED';
    }

    const [participation] = await trx('activity_participants')
      .insert({
        ...data,
        status,
      })
      .onConflict(['activity_id', 'user_id'])
      .merge({ status, message: data.message || null, updated_at: new Date() })
      .returning('*');

    if (status === 'WAITLISTED') {
      await trx('activities')
        .where({ id: data.activity_id })
        .increment('waitlist_count', 1);
    }

    return participation;
  });
};

export const findById = async (id: string): Promise<Participation | null> => {
  const p = await db('activity_participants').where({ id }).first();
  return p || null;
};

export const findByActivityAndUser = async (activityId: string, userId: string): Promise<Participation | null> => {
  const p = await db('activity_participants')
    .where({ activity_id: activityId, user_id: userId })
    .first();
  return p || null;
};

export const listByActivity = async (activityId: string) => {
  return await db('activity_participants')
    .join('users', 'activity_participants.user_id', '=', 'users.id')
    .select(
      'activity_participants.*',
      'users.display_name',
      'users.profile_photo_url',
      'users.reliability_score',
      'users.completed_activities_count'
    )
    .where({ activity_id: activityId })
    .orderBy('activity_participants.created_at', 'asc');
};

const updateCounters = async (activityId: string, trx: any) => {
  const approved = await trx('activity_participants')
    .where({ activity_id: activityId, status: 'APPROVED' })
    .count('id as count')
    .first();
  
  const waitlisted = await trx('activity_participants')
    .where({ activity_id: activityId, status: 'WAITLISTED' })
    .count('id as count')
    .first();

  await trx('activities')
    .where({ id: activityId })
    .update({
      approved_count: parseInt(approved.count as string),
      waitlist_count: parseInt(waitlisted.count as string),
    });
};

export const transitionStatus = async (id: string, newStatus: ParticipationStatus, actorId: string): Promise<Participation | null> => {
  return await db.transaction(async (trx) => {
    const p = await trx('activity_participants').where({ id }).first();
    if (!p) throw new Error('Participation record not found');

    const activity = await trx('activities').where({ id: p.activity_id }).first();
    if (!activity) throw new Error('Activity not found');

    // Authorization check
    if (activity.host_id !== actorId && p.user_id !== actorId) {
      throw new Error('Unauthorized');
    }

    // Host only actions
    if (['APPROVED', 'REJECTED', 'WAITLISTED'].includes(newStatus) && activity.host_id !== actorId) {
      throw new Error('Only the host can perform this action');
    }

    // Participant only actions
    if (newStatus === 'CANCELLED' && p.user_id !== actorId) {
      throw new Error('Only the participant can cancel their request');
    }

    const allowed = PARTICIPATION_VALID_TRANSITIONS[p.status as ParticipationStatus];
    if (!allowed.includes(newStatus)) {
      throw new Error(`Invalid status transition from ${p.status} to ${newStatus}`);
    }

    // Capacity check when approving
    if (newStatus === 'APPROVED' && activity.approved_count >= activity.max_participants) {
      throw new Error('Activity is already full. Move someone to waitlist first.');
    }

    const [updated] = await trx('activity_participants')
      .where({ id })
      .update({
        status: newStatus,
        responded_at: ['APPROVED', 'REJECTED'].includes(newStatus) ? new Date() : p.responded_at,
        updated_at: new Date(),
      })
      .returning('*');

    await updateCounters(activity.id, trx);

    // Handle Trust Impacts
    if (newStatus === 'APPROVED') {
      await attendanceService.createInitialRecord(activity.id, p.user_id);
    }

    if (newStatus === 'CANCELLED') {
      await trustOutcomeService.handleCancellation(activity.id, p.user_id, trx);
    }

    return updated;
  });
};
