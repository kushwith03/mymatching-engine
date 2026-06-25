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
    await ensureNotRestricted(currentUserId);

    if (existingIdentity && existingIdentity.user_id !== currentUserId) {
      throw new IdentityError(
        StatusCodes.CONFLICT,
        'This Google account is already linked to another MyMatching profile.',
      );
    }

    if (profile.email) {
      const emailOwner = await userService.findByPrimaryEmail(profile.email);
      if (emailOwner && emailOwner.id !== currentUserId) {
        throw new IdentityError(StatusCodes.CONFLICT, 'An account with this email already exists.');
      }
    }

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
      await ensureNotRestricted(existingIdentity.user_id);
      const user = await userService.findById(existingIdentity.user_id);
      if (!user) throw new IdentityError(StatusCodes.INTERNAL_SERVER_ERROR, 'Identity desync: User record missing.');
      return user;
    }

    if (profile.email) {
      const emailOwner = await userService.findByPrimaryEmail(profile.email);
      if (emailOwner) {
        throw new IdentityError(
          StatusCodes.CONFLICT,
          'An account with this email already exists. Please log in with your email and password, and link your Google account from your Profile Settings.',
        );
      }
    }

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

export interface FirebaseProfile {
  uid: string;
  phone_number: string;
}

export const resolveFirebaseIdentity = async (
  profile: FirebaseProfile,
  currentUserId?: string,
): Promise<userService.User> => {
  // Extract 10-digit number from E.164 format (+91XXXXXXXXXX)
  const localPhoneNumber = profile.phone_number.replace(/\D/g, '').slice(-10);

  const existingIdentity = await userService.findIdentity('FIREBASE', profile.uid);

  if (currentUserId) {
    // --- SCENARIO: LINKING TO AUTHENTICATED ACCOUNT ---
    await ensureNotRestricted(currentUserId);

    if (existingIdentity && existingIdentity.user_id !== currentUserId) {
      throw new IdentityError(
        StatusCodes.CONFLICT,
        'This phone number is already linked to another MyMatching profile.',
      );
    }

    const phoneOwner = await userService.findByPhoneNumber(localPhoneNumber);
    if (phoneOwner && phoneOwner.id !== currentUserId) {
      throw new IdentityError(StatusCodes.CONFLICT, 'An account with this phone number already exists.');
    }

    if (!existingIdentity) {
      await db.transaction(async (trx) => {
        // Remove any old OTP identities if present
        await trx('user_identities').where({ user_id: currentUserId, provider: 'OTP' }).del();
        await userService.linkIdentity(currentUserId, 'FIREBASE', profile.uid, profile.phone_number, trx);
        await userService.update(currentUserId, { phone_number: localPhoneNumber }, trx);
        await trustTierService.recalculateIdentityTier(currentUserId, trx);
      });
    }

    const user = await userService.findById(currentUserId);
    if (!user) throw new IdentityError(StatusCodes.NOT_FOUND, 'User find failed after linking');
    return user;
  } else {
    // --- SCENARIO: LOGIN / SIGNUP MODE ---
    if (existingIdentity) {
      await ensureNotRestricted(existingIdentity.user_id);
      const user = await userService.findById(existingIdentity.user_id);
      if (!user) throw new IdentityError(StatusCodes.INTERNAL_SERVER_ERROR, 'Identity desync: User record missing.');
      return user;
    }

    const phoneOwner = await userService.findByPhoneNumber(localPhoneNumber);
    if (phoneOwner) {
      throw new IdentityError(
        StatusCodes.CONFLICT,
        'An account with this phone number already exists. Please log in with your email or Google, and link your phone number from your Profile Settings.',
      );
    }

    return await db.transaction(async (trx) => {
      logger.info(`Provisioning new user via Firebase Phone Auth: ${profile.uid}`);
      const newUser = await userService.create(
        {
          phoneNumber: localPhoneNumber,
        },
        trx,
      );
      await userService.linkIdentity(newUser.id, 'FIREBASE', profile.uid, profile.phone_number, trx);
      await trustTierService.recalculateIdentityTier(newUser.id, trx);
      return newUser;
    });
  }
};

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
