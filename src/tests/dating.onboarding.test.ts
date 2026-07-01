import { jest } from '@jest/globals';
import db from '../database/knex.js';
import * as datingProfileService from '../modules/dating/datingProfile.service.js';
import * as verificationService from '../modules/auth/verification.service.js';

jest.setTimeout(30000);

describe('Dating Onboarding & Trust Lifecycle Refactor', () => {
  let userId: string;

  beforeAll(async () => {
    // Create User with baseline reliability score (4.0) instead of legacy 101+
    const timestamp = Date.now();
    const [u] = await db('users')
      .insert({
        phone_number: `+1888${timestamp.toString().slice(-7)}`,
        primary_email: `testonboarding${timestamp}@example.com`,
        display_name: 'Onboarding Test User',
        reliability_score: 4.0,
      })
      .returning('*');
    userId = u.id;
  });

  afterAll(async () => {
    if (userId) {
      await db('user_verifications').where({ user_id: userId }).del();
      await db('users').where({ id: userId }).del();
    }
  });

  it('should fail to create dating profile if selfie liveness verification is missing', async () => {
    await expect(
      datingProfileService.createProfile({
        user_id: userId,
        gender: 'MALE',
        interested_in: ['FEMALE'],
        community_guidelines_accepted: true,
        age_confirmed: true,
      }),
    ).rejects.toThrow('Gov ID / Live Selfie Verification is required as the final step');
  });

  it('should succeed creating dating profile once selfie verified, age confirmed, and guidelines accepted, even with score 4.0 (< 101)', async () => {
    // Complete Live Selfie Verification
    await verificationService.processSelfieLiveness(userId);

    const profile = await datingProfileService.createProfile({
      user_id: userId,
      gender: 'MALE',
      interested_in: ['FEMALE'],
      community_guidelines_accepted: true,
      age_confirmed: true,
    });

    expect(profile).toBeDefined();
    expect(profile.user_id).toBe(userId);
    expect(Number(profile.min_required_rs)).toBe(4.0);
  });
});
