import { StatusCodes } from 'http-status-codes';
import db from '../../database/knex.js';
import * as userService from '../user/user.service.js';
import * as trustTierService from '../trust/trust.tier.service.js';
import * as restrictionService from '../trust/trust.restriction.service.js';
import logger from '../../utils/logger.js';

export class IdentityError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'IdentityError';
  }
}

export interface GoogleProfile {
  id: string;
  email: string | null;
  email_verified: boolean;
  name: string | null;
  picture: string | null;
}

/**
 * UnifiedIdentityService
 *
 * Enforces MyMatching's strict account-linking and anti-abuse policies.
 * Responsible for finding, creating, and linking identities.
 */
export const resolveGoogleIdentity = async (
  profile: GoogleProfile,
  currentUserId?: string,
): Promise<userService.User> => {
  if (!profile.email_verified) {
    logger.warn(`Google OAuth rejected: Unverified email for Google ID ${profile.id}`);
    throw new IdentityError(StatusCodes.UNAUTHORIZED, 'Google email must be verified.');
  }

  const existingIdentity = await userService.findIdentity('GOOGLE', profile.id);

  if (currentUserId) {
    // --- SCENARIO: LINKING TO AUTHENTICATED ACCOUNT ---

    // 1. Enforce Banned-Account Restriction
    await ensureNotRestricted(currentUserId);

    // 2. Existing Provider ID Collision Check
    if (existingIdentity && existingIdentity.user_id !== currentUserId) {
      logger.warn(
        `Collision: User ${currentUserId} attempted to link Google ID already bound to ${existingIdentity.user_id}`,
      );
      throw new IdentityError(
        StatusCodes.CONFLICT,
        'This Google account is already linked to another MyMatching profile.',
      );
    }

    // 3. Existing Email Collision Check (Ensure someone else doesn't own this email natively)
    if (profile.email) {
      const emailOwner = await userService.findByPrimaryEmail(profile.email);
      if (emailOwner && emailOwner.id !== currentUserId) {
        throw new IdentityError(StatusCodes.CONFLICT, 'An account with this email already exists.');
      }
    }

    // Proceed with Link
    if (!existingIdentity) {
      await userService.linkIdentity(currentUserId, 'GOOGLE', profile.id, profile.email);
      await trustTierService.recalculateIdentityTier(currentUserId);
    }

    const user = await userService.findById(currentUserId);
    if (!user) throw new IdentityError(StatusCodes.NOT_FOUND, 'User find failed after linking');
    return user;
  } else {
    // --- SCENARIO: LOGIN / SIGNUP MODE ---

    if (existingIdentity) {
      // User exists via Google Login.
      // Enforce Banned-Account Restriction before returning them.
      await ensureNotRestricted(existingIdentity.user_id);

      const user = await userService.findById(existingIdentity.user_id);
      if (!user)
        throw new IdentityError(
          StatusCodes.INTERNAL_SERVER_ERROR,
          'Identity desync: User record missing.',
        );
      return user;
    }

    // Identity does not exist. Check for collisions before creating.

    // 1. Existing Email Collision Check
    if (profile.email) {
      const emailOwner = await userService.findByPrimaryEmail(profile.email);
      if (emailOwner) {
        // SCENARIO C: DO NOT AUTO-MERGE. Return 409.
        logger.warn(
          `Email Collision: Google login for ${profile.email} matched existing user ${emailOwner.id}. Rejected auto-merge.`,
        );
        throw new IdentityError(
          StatusCodes.CONFLICT,
          'An account with this email already exists. Please log in with your email and password, and link your Google account from your Profile Settings.',
        );
      }
    }

    // Provision new Tier 0 user in a single transaction
    return await db.transaction(async (trx) => {
      logger.info(`Provisioning new Tier 0 user via Google OAuth: ${profile.id}`);
      const newUser = await userService.create(
        {
          primaryEmail: profile.email,
          displayName: profile.name,
          profilePhotoUrl: profile.picture,
        },
        trx,
      );
      await userService.linkIdentity(newUser.id, 'GOOGLE', profile.id, profile.email, trx);
      await trustTierService.recalculateIdentityTier(newUser.id, trx);
      return newUser;
    });
  }
};

/**
 * Validates that the provided user_id does not have any active trust restrictions.
 */
const ensureNotRestricted = async (userId: string) => {
  const restrictions = await restrictionService.getActiveRestrictions(userId);
  if (restrictions && restrictions.length > 0) {
    logger.warn(`Restricted identity ${userId} attempted OAuth flow.`);
    throw new IdentityError(
      StatusCodes.FORBIDDEN,
      'Identity associated with a restricted account.',
    );
  }
};
