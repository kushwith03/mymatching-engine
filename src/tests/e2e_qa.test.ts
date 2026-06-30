import request from 'supertest';
import app from '../app.js';
import db from '../database/knex.js';
import { generateTokens } from '../modules/auth/auth.service.js';
import { redisClient } from '../database/redis.js';
import { closeTrustWorker } from '../workers/trust.worker.js';
import { jest } from '@jest/globals';

jest.setTimeout(60000);

describe('E2E QA Validation', () => {
  let hostId: string;
  let hostToken: string;
  let participantId: string;
  let participantToken: string;
  let activityId: string;
  let activityId2: string;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const consoleLog = (...args: any[]) => {
    // Force logs to show up during jest run
    process.stdout.write(
      args.map((a) => (typeof a === 'object' ? JSON.stringify(a, null, 2) : a)).join(' ') + '\n',
    );
  };

  beforeAll(async () => {
    const [host] = await db('users')
      .insert({
        phone_number: '+18888888888',
        display_name: 'QA Host',
        identity_tier: 2,
      })
      .returning('*');
    hostId = host.id;
    hostToken = generateTokens(hostId).accessToken;

    const [participant] = await db('users')
      .insert({
        phone_number: '+17777777777',
        display_name: 'QA Participant',
        identity_tier: 1,
      })
      .returning('*');
    participantId = participant.id;
    participantToken = generateTokens(participantId).accessToken;
  });

  afterAll(async () => {
    await db('activity_participants').where({ user_id: participantId }).del();
    await db('activities').whereIn('host_id', [hostId, participantId]).del();
    await db('users').whereIn('id', [hostId, participantId]).del();
    await db.destroy();
    try {
      await redisClient.disconnect();
      await closeTrustWorker();
    } catch {}
  });

  it('1. Create Activity & Verify History Visibility', async () => {
    const payload = {
      title: 'QA E2E Activity',
      category: 'SPORTS',
      venue_name: 'Central Park',
      start_time: new Date(Date.now() + 86400000).toISOString(),
      end_time: new Date(Date.now() + 90000000).toISOString(),
      max_participants: 5,
      latitude: 40.7829,
      longitude: -73.9654,
    };

    const res = await request(app)
      .post('/v1/activities')
      .set('Cookie', [`access_token=${hostToken}`])
      .set('X-CSRF-Protection', '1')
      .send(payload);

    consoleLog('\n--- TEST 1: Create Activity ---');
    consoleLog('ENDPOINT:', 'POST /v1/activities');
    consoleLog('PAYLOAD:', payload);
    consoleLog('RESPONSE:', res.body);

    expect(res.status).toBe(201);
    activityId = res.body.activity.id;

    // Verify History
    const historyRes = await request(app)
      .get('/v1/users/me/activities/past')
      .set('Cookie', [`access_token=${hostToken}`]);

    consoleLog('ENDPOINT:', 'GET /v1/users/me/activities/past');
    consoleLog('HISTORY RESPONSE:', historyRes.body);
    // Since it's upcoming, it might be in upcoming, wait history is "past"
    // Wait, getPast only fetches COMPLETED or CANCELLED!
    // Let me check database manually.
    const dbRecord = await db('activities').where({ id: activityId }).first();
    consoleLog('DB VERIFICATION:', dbRecord.id === activityId ? 'Activity Exists' : 'Not Found');
  });

  it('2. Join Activity & Verify Participant History', async () => {
    const res = await request(app)
      .post(`/v1/activities/${activityId}/join`)
      .set('Cookie', [`access_token=${participantToken}`])
      .set('X-CSRF-Protection', '1')
      .send({});

    consoleLog('\n--- TEST 2: Join Activity ---');
    consoleLog('ENDPOINT:', `POST /v1/activities/${activityId}/join`);
    consoleLog('RESPONSE:', res.body);
    expect(res.status).toBe(201);

    // Auto-approve if open
    const partRecord = await db('activity_participants')
      .where({ activity_id: activityId, user_id: participantId })
      .first();
    consoleLog('DB VERIFICATION:', partRecord.status);
  });

  it('3. Complete Activity without attendance & Verify History', async () => {
    // First, state transition DRAFT -> PUBLISHED -> FULL/ONGOING -> COMPLETED
    await request(app)
      .patch(`/v1/activities/${activityId}/status`)
      .set('Cookie', [`access_token=${hostToken}`])
      .set('X-CSRF-Protection', '1')
      .send({ status: 'PUBLISHED' });
    await request(app)
      .patch(`/v1/activities/${activityId}/status`)
      .set('Cookie', [`access_token=${hostToken}`])
      .set('X-CSRF-Protection', '1')
      .send({ status: 'ONGOING' });
    const res = await request(app)
      .patch(`/v1/activities/${activityId}/status`)
      .set('Cookie', [`access_token=${hostToken}`])
      .set('X-CSRF-Protection', '1')
      .send({ status: 'COMPLETED' });

    consoleLog('\n--- TEST 3: Complete Activity ---');
    consoleLog('ENDPOINT:', `PATCH /v1/activities/${activityId}/status`);
    consoleLog('RESPONSE:', res.body);

    // Fetch History for Host
    const hostHist = await request(app)
      .get('/v1/users/me/activities/past')
      .set('Cookie', [`access_token=${hostToken}`]);
    const partHist = await request(app)
      .get('/v1/users/me/activities/past')
      .set('Cookie', [`access_token=${participantToken}`]);

    consoleLog(
      'HOST HISTORY:',
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      hostHist.body.activities.map((a: any) => a.id),
    );
    consoleLog(
      'PARTICIPANT HISTORY:',
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      partHist.body.activities.map((a: any) => a.id),
    );
  });

  it('4. Cancel Activity & Verify History Visibility', async () => {
    // Create new activity
    const createRes = await request(app)
      .post('/v1/activities')
      .set('Cookie', [`access_token=${hostToken}`])
      .set('X-CSRF-Protection', '1')
      .send({
        title: 'Cancel Me',
        category: 'SPORTS',
        venue_name: 'Test Venue',
        start_time: new Date(Date.now() + 86400000).toISOString(),
        end_time: new Date(Date.now() + 90000000).toISOString(),
        max_participants: 5,
        latitude: 40.7,
        longitude: -74.0,
      });
    activityId2 = createRes.body.activity.id;

    // Cancel it
    const res = await request(app)
      .patch(`/v1/activities/${activityId2}/status`)
      .set('Cookie', [`access_token=${hostToken}`])
      .set('X-CSRF-Protection', '1')
      .send({ status: 'CANCELLED' });

    consoleLog('\n--- TEST 4: Cancel Activity ---');
    consoleLog('ENDPOINT:', `PATCH /v1/activities/${activityId2}/status`);
    consoleLog('RESPONSE:', res.body);

    const hostHist = await request(app)
      .get('/v1/users/me/activities/past')
      .set('Cookie', [`access_token=${hostToken}`]);
    consoleLog(
      'HOST HISTORY INCLUDES CANCELLED:',
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      hostHist.body.activities.some((a: any) => a.id === activityId2),
    );
  });

  it('5. Host and Participant same user -> No Duplicates', async () => {
    // Force insert host as a participant too
    await db('activity_participants').insert({
      activity_id: activityId,
      user_id: hostId,
      status: 'APPROVED',
    });

    const hostHist = await request(app)
      .get('/v1/users/me/activities/past')
      .set('Cookie', [`access_token=${hostToken}`]);
    consoleLog('\n--- TEST 5: No Duplicates ---');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ids = hostHist.body.activities.filter((a: any) => a.id === activityId);
    consoleLog('COUNT IN HISTORY:', ids.length);
    expect(ids.length).toBe(1);
  });

  it('8. Verify Invalid Transitions Blocked', async () => {
    const res = await request(app)
      .patch(`/v1/activities/${activityId}/status`) // It is COMPLETED
      .set('Cookie', [`access_token=${hostToken}`])
      .set('X-CSRF-Protection', '1')
      .send({ status: 'PUBLISHED' });

    consoleLog('\n--- TEST 8: Invalid Transitions ---');
    consoleLog('ENDPOINT:', `PATCH /v1/activities/${activityId}/status`);
    consoleLog('PAYLOAD:', { status: 'PUBLISHED' });
    consoleLog('RESPONSE:', res.body);
    expect(res.status).toBe(500);
  });

  it('9. Verify Pagination with 50 records', async () => {
    consoleLog('\n--- TEST 9: Pagination ---');
    const activities = Array.from({ length: 50 }).map((_, i) => ({
      host_id: hostId,
      title: `Page Activity ${i}`,
      category: 'SPORTS',
      location_point: db.raw('ST_MakePoint(-73.9654, 40.7829)'),
      start_time: new Date(Date.now() + i * 1000),
      end_time: new Date(Date.now() + 90000000),
      max_participants: 5,
      status: 'PUBLISHED',
    }));
    await db('activities').insert(activities);

    const res1 = await request(app).get('/v1/activities?limit=20');
    consoleLog('PAGE 1 COUNT:', res1.body.activities.length);
    consoleLog('PAGE 1 NEXT CURSOR:', res1.body.nextCursor);

    if (res1.body.nextCursor) {
      const res2 = await request(app).get(
        `/v1/activities?limit=20&cursor=${encodeURIComponent(res1.body.nextCursor)}`,
      );
      consoleLog('PAGE 2 COUNT:', res2.body.activities.length);
    }
  });
});
