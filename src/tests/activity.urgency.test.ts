import request from 'supertest';
import app from '../app.js';
import db from '../database/knex.js';
import { generateTokens } from '../modules/auth/auth.service.js';
import { redisClient } from '../database/redis.js';
import { closeTrustWorker } from '../workers/trust.worker.js';
import { jest } from '@jest/globals';

jest.setTimeout(30000);

describe('Activity Urgency (Need Players Now)', () => {
  let hostId: string;
  let hostToken: string;
  let activityId: string;

  beforeAll(async () => {
    // Basic setup assuming users and a valid activity exists
    // This is a simplified test structure
    const [user] = await db('users')
      .insert({
        phone_number: '+19999999999',
        display_name: 'Urgent Host',
        identity_tier: 2,
        reliability_score: 5.0,
      })
      .returning('*');

    hostId = user.id;
    hostToken = generateTokens(hostId).accessToken;

    const [activity] = await db('activities')
      .insert({
        host_id: hostId,
        title: 'Urgent Football',
        category: 'OUTDOOR',
        venue_name: 'Turf',
        location_point: db.raw('ST_MakePoint(77.5946, 12.9716)'),
        start_time: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours from now
        end_time: new Date(Date.now() + 3 * 60 * 60 * 1000),
        max_participants: 10,
        status: 'OPEN',
      })
      .returning('*');

    activityId = activity.id;
  });

  afterAll(async () => {
    await db('activities').where({ id: activityId }).del();
    await db('users').where({ id: hostId }).del();
    await db.destroy();
    try {
      await redisClient.disconnect();
      await closeTrustWorker();
    } catch {
      // Ignore
    }
  });

  it('should allow host to mark activity as urgent', async () => {
    const res = await request(app)
      .patch(`/v1/activities/${activityId}/urgency`)
      .set('Cookie', [`access_token=${hostToken}`])
      .set('X-CSRF-Protection', '1')
      .send({ is_urgent: true });

    if (res.status !== 200) {
      console.log('Error Response:', JSON.stringify(res.body, null, 2));
    }

    expect(res.status).toBe(200);
    expect(res.body.activity.is_urgent).toBe(true);
    expect(res.body.activity.urgent_toggle_count).toBe(1);
    expect(res.body.activity.urgent_at).not.toBeNull();
  });

  it('should prevent toggling urgency again within cooldown period', async () => {
    // Attempting to toggle again immediately
    const res = await request(app)
      .patch(`/v1/activities/${activityId}/urgency`)
      .set('Cookie', [`access_token=${hostToken}`])
      .set('X-CSRF-Protection', '1')
      .send({ is_urgent: true });

    expect(res.status).not.toBe(200);
  });
});
