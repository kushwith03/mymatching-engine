import * as activityRepository from './activity.repository.js';
import * as activityStateService from './activity.state.service.js';

export const processAutoCompletion = async () => {
  const bufferHours = 2;
  const cutoff = new Date(Date.now() - bufferHours * 60 * 60 * 1000);

  const activities = await activityRepository.getExpiredOpenActivities(cutoff);

  for (const activity of activities) {
    try {
      await activityStateService.transitionStatus(activity.id, 'COMPLETED');
    } catch (error) {
      console.error(`Auto-completion failed for activity ${activity.id}:`, error);
    }
  }
};
