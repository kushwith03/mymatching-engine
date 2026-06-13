import db from '../../database/knex.js';
import { Participation, ParticipationStatus, PARTICIPATION_VALID_TRANSITIONS } from './participation.types.js';
import * as participationRepository from './participation.repository.js';
import * as capacityService from './participation.capacity.service.js';
import * as activityService from '../activity/activity.service.js';
import * as attendanceService from '../attendance/attendance.service.js';
import * as trustOutcomeService from '../trust/trust.outcome.service.js';
import * as restrictionService from '../trust/trust.restriction.service.js';
import { trustQueue } from '../../workers/trust.worker.js';

export interface JoinRequestDTO {
  activity_id: string;
  user_id: string;
  message?: string;
}

export const createJoinRequest = async (data: JoinRequestDTO): Promise<Participation> => {
  const restrictions = await restrictionService.getActiveRestrictions(data.user_id);
  if (restrictions.length > 0) {
    throw new Error(`Account Restricted: ${restrictions[0].reason}`);
  }

  return await db.transaction(async (trx) => {
    const activity = await activityService.findById(data.activity_id);
    if (!activity) throw new Error('Activity not found');
    if (activity.host_id === data.user_id) throw new Error('Hosts cannot join own activities');
    
    if (['CANCELLED', 'COMPLETED'].includes(activity.status)) {
      throw new Error(`Cannot join ${activity.status.toLowerCase()} activity`);
    }

    const existing = await participationRepository.findByActivityAndUser(data.activity_id, data.user_id, trx);
    if (existing && !['CANCELLED', 'REJECTED'].includes(existing.status)) {
      throw new Error('Already requested');
    }

    const isRoomAvailable = await capacityService.checkCapacity(activity, trx);
    const status: ParticipationStatus = isRoomAvailable ? 'PENDING' : 'WAITLISTED';

    const participation = await participationRepository.create({
      ...data,
      status,
    }, trx);

    await capacityService.updateActivityCounters(activity.id, trx);

    return participation;
  });
};

export const transitionStatus = async (id: string, newStatus: ParticipationStatus, actorId: string): Promise<Participation | null> => {
  return await db.transaction(async (trx) => {
    const p = await participationRepository.findById(id, trx);
    if (!p) throw new Error('Not found');

    const activity = await trx('activities').where({ id: p.activity_id }).first();
    if (!activity) throw new Error('Activity not found');

    // Auth & Permission checks
    if (activity.host_id !== actorId && p.user_id !== actorId) throw new Error('Unauthorized');
    if (['APPROVED', 'REJECTED', 'WAITLISTED'].includes(newStatus) && activity.host_id !== actorId) {
      throw new Error('Host only');
    }
    if (newStatus === 'CANCELLED' && p.user_id !== actorId) throw new Error('Participant only');

    const allowed = PARTICIPATION_VALID_TRANSITIONS[p.status as ParticipationStatus];
    if (!allowed.includes(newStatus)) throw new Error('Invalid transition');

    if (newStatus === 'APPROVED') {
      const isRoomAvailable = await capacityService.checkCapacity(activity, trx);
      if (!isRoomAvailable) throw new Error('Full');
    }

    const updated = await participationRepository.update(id, {
      status: newStatus,
      responded_at: ['APPROVED', 'REJECTED'].includes(newStatus) ? new Date() : p.responded_at,
    }, trx);

    await capacityService.updateActivityCounters(activity.id, trx);

    if (newStatus === 'APPROVED') await attendanceService.createInitialRecord(activity.id, p.user_id);
    if (newStatus === 'CANCELLED') {
      await trustOutcomeService.handleCancellation(activity.id, p.user_id, trx);
      // Trigger waitlist promotion when a slot opens
      await trustQueue.add('process-waitlist-promotions', { activityId: activity.id });
    }

    return updated;
  });
};

export const findById = async (id: string) => participationRepository.findById(id);
export const findByActivityAndUser = async (aId: string, uId: string) => participationRepository.findByActivityAndUser(aId, uId);
export const listByActivity = async (id: string) => participationRepository.listByActivity(id);
