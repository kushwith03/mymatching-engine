import * as activityRepository from './activity.repository.js';
import * as activityStateService from './activity.state.service.js';
import db from '../../database/knex.js';
import type { Knex } from 'knex';

export const processAutoCompletion = async () => {
  const bufferHours = 0;
  const cutoff = new Date(Date.now() - bufferHours * 60 * 60 * 1000);

  const activities = await activityRepository.getExpiredOpenActivities(cutoff);

  for (const activity of activities) {
    try {
      if (['OPEN', 'PUBLISHED', 'FULL'].includes(activity.status)) {
        await activityStateService.transitionStatus(activity.id, 'ONGOING');
      }
      await activityStateService.transitionStatus(activity.id, 'COMPLETED');
    } catch (error) {
      console.error(`Auto-completion failed for activity ${activity.id}:`, error);
    }
  }

  // Auto-expire Urgency
  await db('activities')
    .where('is_urgent', true)
    .where((builder: Knex.QueryBuilder) => {
      builder
        .where('status', 'FULL')
        .orWhere('start_time', '<=', new Date())
        .orWhere('urgent_at', '<', new Date(Date.now() - 4 * 60 * 60 * 1000)); // Max 4 hours of urgency
    })
    .update({
      is_urgent: false,
      urgent_at: null,
      updated_at: new Date(),
    });
};
