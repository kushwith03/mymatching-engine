import db from '../../database/knex.js';
import * as datingProfileRepository from './datingProfile.repository.js';
import {
  DatingProfile,
  CreateDatingProfileDTO,
  UpdateDatingProfileDTO,
  DATING_TRUST_CONFIG,
} from './dating.types.js';

/**
 * Service handling Dating Profile lifecycle and Trust Tier verification.
 */
export const createProfile = async (data: CreateDatingProfileDTO): Promise<DatingProfile> => {
  const user = await db('users').where({ id: data.user_id }).first();
  if (!user) {
    throw new Error('USER_NOT_FOUND');
  }

  // 1. Google / Email Identity Verification
  const googleIdentity = await db('user_identities')
    .where({ user_id: user.id, provider: 'GOOGLE' })
    .first();
  const hasVerifiedEmail = user.primary_email || googleIdentity;
  if (!hasVerifiedEmail) {
    throw new Error(
      'Google/Email Verification is required as the first step to join the Dating Module',
    );
  }

  // 2. Phone Number Verification
  if (!user.phone_number) {
    throw new Error(
      'Phone Number Verification is required as the second step after Email/Google Verification',
    );
  }

  // 3. Gov ID / Liveness Verification & Age Confirmation (18+)
  const verifications = await db('user_identities')
    .select('type', 'status', 'metadata')
    .from('user_verifications')
    .where({ user_id: user.id, status: 'VERIFIED' });

  const hasSelfieOrGovId = verifications.some(
    (v) => v.type === 'LIVENESS_SELFIE' || v.type === 'IDENTITY_GOV',
  );
  if (!hasSelfieOrGovId) {
    throw new Error('Gov ID / Live Selfie Verification is required as the final step');
  }

  const latestGov = verifications.find((v) => v.type === 'IDENTITY_GOV');
  const meta = latestGov?.metadata
    ? typeof latestGov.metadata === 'string'
      ? JSON.parse(latestGov.metadata)
      : latestGov.metadata
    : null;
  const isAdultVerified = meta?.verified_age ? meta.verified_age >= 18 : false;
  if (!data.age_confirmed && !isAdultVerified) {
    throw new Error('Age Confirmation (18+) is required to join the Dating Module');
  }

  // 4. Accept Dating Community Guidelines
  if (!data.community_guidelines_accepted) {
    throw new Error('You must accept the Dating Community Guidelines to join');
  }

  if (data.is_mystery_opt_in) {
    if (user.reliability_score < DATING_TRUST_CONFIG.MIN_SCORE_MYSTERY) {
      throw new Error(
        `Mystery Challenges require a Reliability Score of at least ${DATING_TRUST_CONFIG.MIN_SCORE_MYSTERY}`,
      );
    }
    if (user.identity_tier < 2) {
      throw new Error('Mystery Challenges require ID Verification (Tier 2 Identity)');
    }
  }

  const existing = await datingProfileRepository.findByUserId(data.user_id);
  if (existing) {
    throw new Error('Dating profile already exists for this user');
  }

  return datingProfileRepository.createProfile(data, undefined, user);
};

export const getProfileByUserId = async (userId: string): Promise<DatingProfile> => {
  const profile = await datingProfileRepository.findByUserId(userId);
  if (!profile) {
    throw new Error('DATING_PROFILE_NOT_FOUND');
  }
  return profile;
};

export const updateProfile = async (
  userId: string,
  updates: UpdateDatingProfileDTO,
): Promise<DatingProfile> => {
  const user = await db('users').where({ id: userId }).first();
  if (!user) {
    throw new Error('USER_NOT_FOUND');
  }

  if (updates.is_mystery_opt_in) {
    if (user.reliability_score < DATING_TRUST_CONFIG.MIN_SCORE_MYSTERY) {
      throw new Error(
        `Mystery Challenges require a Reliability Score of at least ${DATING_TRUST_CONFIG.MIN_SCORE_MYSTERY}`,
      );
    }
    if (user.identity_tier < 2) {
      throw new Error('Mystery Challenges require ID Verification (Tier 2 Identity)');
    }
  }

  const updated = await datingProfileRepository.updateProfile(userId, updates);
  if (!updated) {
    throw new Error('DATING_PROFILE_NOT_FOUND');
  }
  return updated;
};

export const deleteProfile = async (userId: string): Promise<void> => {
  const deleted = await datingProfileRepository.deleteProfile(userId);
  if (!deleted) {
    throw new Error('DATING_PROFILE_NOT_FOUND');
  }
};
