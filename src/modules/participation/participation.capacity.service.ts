import db from '../../database/knex.js';
import * as participationRepository from './participation.repository.js';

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

  const updates: any = {
    approved_count: approvedCount,
    waitlist_count: waitlistCount,
  };

  await connection('activities').where({ id: activityId }).update(updates);

  if ((activity.status === 'OPEN' || activity.status === 'PUBLISHED') && approvedCount >= activity.max_participants) {
    const { ActivityStateMachine } = await import('../activity/activity.state.service.js');
    await ActivityStateMachine.transition(activityId, 'FULL', undefined, connection);
  } else if (activity.status === 'FULL' && approvedCount < activity.max_participants) {
    const { ActivityStateMachine } = await import('../activity/activity.state.service.js');
    await ActivityStateMachine.transition(activityId, 'PUBLISHED', undefined, connection);
  }
};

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
