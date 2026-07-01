import { jest } from '@jest/globals';
import db from '../database/knex.js';
import { redisClient } from '../database/redis.js';
import { closeTrustWorker } from '../workers/trust.worker.js';
import * as safetyService from '../modules/dating/safety.service.js';

jest.setTimeout(30000);

describe('Safety & Trust Service Integration', () => {
  let userAId: string;
  let userBId: string;
  let matchId: string;
  let challengeId: string;

  beforeAll(async () => {
    // Create User A
    const [uA] = await db('users')
      .insert({
        phone_number: '+18885550001',
        display_name: 'Safety User A',
        reliability_score: 5.0,
      })
      .returning('*');
    userAId = uA.id;

    // Create User B
    const [uB] = await db('users')
      .insert({
        phone_number: '+18885550002',
        display_name: 'Safety User B',
        reliability_score: 5.0,
      })
      .returning('*');
    userBId = uB.id;

    // Setup Universal Profile intents & connection preferences
    await db('users')
      .where({ id: userAId })
      .update({
        gender: 'MALE',
        active_intents: ['DATING'],
        connection_preferences: JSON.stringify({
          interested_in: ['FEMALE'],
          is_mystery_opt_in: true,
        }),
      });
    await db('users')
      .where({ id: userBId })
      .update({
        gender: 'FEMALE',
        active_intents: ['DATING'],
        connection_preferences: JSON.stringify({
          interested_in: ['MALE'],
          is_mystery_opt_in: true,
        }),
      });

    // Create Match
    const [match] = await db('dating_matches')
      .insert({
        sender_id: userAId,
        receiver_id: userBId,
        status: 'ACCEPTED',
        is_mystery: true,
      })
      .returning('*');
    matchId = match.id;

    // Create Mystery Challenge
    const [challenge] = await db('mystery_challenges')
      .insert({
        match_id: matchId,
        title: 'Safety Test Challenge',
        status: 'ACTIVE',
      })
      .returning('*');
    challengeId = challenge.id;
  });

  afterAll(async () => {
    if (userAId && userBId) {
      await db('safety_incidents').whereIn('user_id', [userAId, userBId]).del();
    }
    if (challengeId) {
      await db('challenge_ratings').where('challenge_id', challengeId).del();
      await db('mystery_challenges').where({ id: challengeId }).del();
    }
    if (matchId) {
      await db('dating_matches').where({ id: matchId }).del();
    }
    if (userAId && userBId) {
      await db('users').whereIn('id', [userAId, userBId]).del();
    }

    await db.destroy();
    try {
      await redisClient.disconnect();
      await closeTrustWorker();
    } catch {
      // Ignore cleanup errors
    }
  });

  it('should trigger emergency SOS and mark challenge as EMERGENCY_CANCELLED', async () => {
    const result = await safetyService.triggerSos(userAId, {
      latitude: 12.9716,
      longitude: 77.5946,
      reason: 'Test Panic Button',
      challenge_id: challengeId,
    });

    expect(result.success).toBe(true);
    expect(result.incident_id).toBeDefined();

    // Verify challenge status updated
    const updatedChallenge = await db('mystery_challenges').where({ id: challengeId }).first();
    expect(updatedChallenge.status).toBe('EMERGENCY_CANCELLED');

    // Verify incident recorded
    const incident = await db('safety_incidents').where({ id: result.incident_id }).first();
    expect(incident.type).toBe('SOS');
    expect(incident.severity).toBe('HIGH');
  });

  it('should submit a low safety rating and deduct reliability score / log incident', async () => {
    const rating = await safetyService.submitChallengeRating(challengeId, userAId, {
      ratee_id: userBId,
      safety_rating: 1,
      trust_rating: 2,
      comments: 'Felt unsafe',
    });

    expect(rating).toBeDefined();
    expect(rating.safety_rating).toBe(1);

    // Verify low safety incident logged
    const incident = await db('safety_incidents')
      .where({ challenge_id: challengeId, type: 'LOW_SAFETY' })
      .first();
    expect(incident).toBeDefined();
  });

  it('should prevent duplicate challenge ratings by the same user', async () => {
    await expect(
      safetyService.submitChallengeRating(challengeId, userAId, {
        ratee_id: userBId,
        safety_rating: 5,
        trust_rating: 5,
      }),
    ).rejects.toThrow('You have already submitted a rating for this challenge');
  });
});
