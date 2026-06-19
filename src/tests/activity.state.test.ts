import { ActivityStateMachine } from '../modules/activity/activity.state.service.js';
import * as activityRepository from '../modules/activity/activity.repository.js';
import { trustQueue } from '../workers/trust.worker.js';
import db from '../database/knex.js';

jest.mock('../modules/activity/activity.repository.js');
jest.mock('../workers/trust.worker.js');
jest.mock('../modules/notification/notification.service.js');
jest.mock('../database/knex.js');

describe('ActivityStateMachine', () => {
  const mockActivity = {
    id: 'activity-1',
    host_id: 'host-1',
    title: 'Test Activity',
    status: 'PUBLISHED',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (activityRepository.findById as jest.Mock).mockResolvedValue(mockActivity);
    (activityRepository.update as jest.Mock).mockImplementation((id, data) => ({
      ...mockActivity,
      ...data,
    }));
  });

  describe('Valid Transitions', () => {
    it('should transition from PUBLISHED to FULL successfully', async () => {
      mockActivity.status = 'PUBLISHED';
      const result = await ActivityStateMachine.transition('activity-1', 'FULL', 'host-1');
      expect(result).toBeDefined();
      expect(result?.status).toBe('FULL');
      expect(activityRepository.update).toHaveBeenCalledWith('activity-1', { status: 'FULL' }, 'host-1');
    });

    it('should transition from PUBLISHED to CANCELLED successfully', async () => {
      mockActivity.status = 'PUBLISHED';
      // Mock db for participants
      const mockDb = jest.fn().mockReturnValue({
        where: jest.fn().mockReturnThis(),
        select: jest.fn().mockResolvedValue([]),
      });
      (ActivityStateMachine as any).db = mockDb;

      const result = await ActivityStateMachine.transition('activity-1', 'CANCELLED', 'host-1');
      expect(result).toBeDefined();
      expect(result?.status).toBe('CANCELLED');
    });
  });

  describe('Invalid Transitions', () => {
    it('should prevent transition from COMPLETED to PUBLISHED', async () => {
      mockActivity.status = 'COMPLETED';
      await expect(
        ActivityStateMachine.transition('activity-1', 'PUBLISHED', 'host-1')
      ).rejects.toThrow(/Invalid status transition/);
    });

    it('should prevent transition from CANCELLED to ONGOING', async () => {
      mockActivity.status = 'CANCELLED';
      await expect(
        ActivityStateMachine.transition('activity-1', 'ONGOING', 'host-1')
      ).rejects.toThrow(/Invalid status transition/);
    });
  });

  describe('Authorization', () => {
    it('should throw Unauthorized if non-host attempts transition', async () => {
      mockActivity.status = 'PUBLISHED';
      await expect(
        ActivityStateMachine.transition('activity-1', 'FULL', 'not-host')
      ).rejects.toThrow(/Unauthorized/);
    });
  });
});
