import db from '../../database/knex.js';
import * as participationRepository from './participation.repository.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const updateActivityCounters = async (activityId: string, trx?: any) => {
  const connection = trx || db;

  const activity = await connection('activities').where({ id: activityId }).first();
  if (!activity) return;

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

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const updates: any = {
    approved_count: approvedCount,
    waitlist_count: waitlistCount,
  };

  await connection('activities').where({ id: activityId }).update(updates);
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const checkCapacity = async (activity: any, trx?: any): Promise<boolean> => {
  const connection = trx || db;

  // Ensure we have a transaction context to lock the row.
  // If we don't, we just fall back to standard select. But this should only be called in a transaction.
  if (trx) {
    // Lock the row to prevent concurrent capacity checks for the same activity
    await connection('activities').where({ id: activity.id }).forUpdate().first();
  }

  const approvedCount = await participationRepository.countByStatus(
    activity.id,
    'APPROVED',
    connection,
  );
  return approvedCount < activity.max_participants;
};
