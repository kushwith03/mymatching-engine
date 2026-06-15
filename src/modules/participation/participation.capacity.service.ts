import db from '../../database/knex.js';
import * as participationRepository from './participation.repository.js';

export const updateActivityCounters = async (activityId: string, trx?: any) => {
  const connection = trx || db;

  const approvedCount = await participationRepository.countByStatus(
    activityId,
    'APPROVED',
    connection,
  );
  const waitlistCount = await participationRepository.countByStatus(
    activityId,
    'WAITLISTED',
    connection,
  );

  await connection('activities').where({ id: activityId }).update({
    approved_count: approvedCount,
    waitlist_count: waitlistCount,
  });
};

export const checkCapacity = async (activity: any, trx?: any): Promise<boolean> => {
  const connection = trx || db;
  const approvedCount = await participationRepository.countByStatus(
    activity.id,
    'APPROVED',
    connection,
  );
  return approvedCount < activity.max_participants;
};
