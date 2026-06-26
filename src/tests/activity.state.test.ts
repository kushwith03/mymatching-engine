import { ActivityStateMachine } from '../modules/activity/activity.state.service.js';
import db from '../database/knex.js';
import { redisClient } from '../database/redis.js';
import { closeTrustWorker } from '../workers/trust.worker.js';

describe('ActivityStateMachine', () => {
  let hostId: string;
  let activityId: string;

  beforeAll(async () => {
    // Clear out existing test data
    await db('activities').del();
    await db('users').del();

    const [u] = await db('users')
      .insert({
        phone_number: '+19999999999',
        display_name: 'Test Host',
      })
      .returning('*');
    
    hostId = u.id;
  });

  afterAll(async () => {
    await db('activities').del();
    await db('users').del();
    await db.destroy();
    try {
      await redisClient.disconnect();
      await closeTrustWorker();
    } catch {}
  });

  beforeEach(async () => {
    await db('activities').del();
    const [act] = await db('activities')
      .insert({
        host_id: hostId,
        title: 'Test Activity',
        category: 'SOCIAL',
        location_point: db.raw(`ST_SetSRID(ST_MakePoint(0, 0), 4326)::geography`),
        start_time: new Date(),
        end_time: new Date(Date.now() + 3600000),
        status: 'PUBLISHED',
      })
      .returning('*');
    
    activityId = act.id;
  });

  describe('Valid Transitions', () => {
    it('should transition from PUBLISHED to FULL successfully', async () => {
      const result = await ActivityStateMachine.transition(activityId, 'FULL', hostId);
      expect(result).toBeDefined();
      expect(result?.status).toBe('FULL');
    });

    it('should transition from PUBLISHED to CANCELLED successfully', async () => {
      const result = await ActivityStateMachine.transition(activityId, 'CANCELLED', hostId);
      expect(result).toBeDefined();
      expect(result?.status).toBe('CANCELLED');
    });
  });

  describe('Invalid Transitions', () => {
    it('should prevent transition from COMPLETED to PUBLISHED', async () => {
      await db('activities').where({ id: activityId }).update({ status: 'COMPLETED' });
      await expect(
        ActivityStateMachine.transition(activityId, 'PUBLISHED', hostId)
      ).rejects.toThrow(/Invalid status transition/);
    });

    it('should prevent transition from CANCELLED to ONGOING', async () => {
      await db('activities').where({ id: activityId }).update({ status: 'CANCELLED' });
      await expect(
        ActivityStateMachine.transition(activityId, 'ONGOING', hostId)
      ).rejects.toThrow(/Invalid status transition/);
    });
  });

  describe('Authorization', () => {
    it('should throw Unauthorized if non-host attempts transition', async () => {
      const fakeHostId = '00000000-0000-0000-0000-000000000000';
      await expect(
        ActivityStateMachine.transition(activityId, 'FULL', fakeHostId)
      ).rejects.toThrow(/Unauthorized/);
    });
  });
});
