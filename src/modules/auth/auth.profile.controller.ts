import { Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import db from '../../database/knex.js';
import * as userService from '../user/user.service.js';

export const getMe = async (req: any, res: Response, next: NextFunction) => {
  try {
    const user = await userService.findById(req.user.id);
    if (!user) return res.status(StatusCodes.NOT_FOUND).json({ error: 'User not found' });

    let verification_details = null;
    if (user.identity_tier >= 2) {
      const verification = await db('user_verifications')
        .where({ user_id: user.id, status: 'VERIFIED' })
        .orderBy('verified_at', 'desc')
        .first();
      if (verification) {
        let meta =
          typeof verification.metadata === 'string'
            ? JSON.parse(verification.metadata)
            : verification.metadata || {};
        verification_details = {
          status: verification.status,
          provider: verification.provider,
          verified_at: verification.verified_at,
          verified_name: meta?.verified_name,
          verified_age: meta?.verified_age,
          verified_dob: meta?.verified_dob,
          verified_gender: meta?.verified_gender,
          verified_masked_id: meta?.verified_masked_id,
        };
      }
    }

    const googleIdentity = await db('user_identities')
      .where({ user_id: user.id, provider: 'GOOGLE' })
      .first();
    const has_google_linked = !!googleIdentity;

    const allVerifications = await db('user_verifications')
      .where({ user_id: user.id, status: 'VERIFIED' });

    const selfieVerified = allVerifications.some(
      (v) => v.type === 'LIVENESS_SELFIE' || v.type === 'IDENTITY_GOV',
    );
    const govIdVerified = allVerifications.some((v) => v.type === 'IDENTITY_GOV');
    const ageVerified = verification_details?.verified_age
      ? verification_details.verified_age >= 18
      : govIdVerified;

    const verifications_status = {
      phone_verified: !!user.phone_number,
      selfie_verified: selfieVerified,
      age_verified: ageVerified,
    };

    res.status(StatusCodes.OK).json({
      user: { ...user, has_google_linked, verification_details, verifications_status },
    });
  } catch (error) {
    next(error);
  }
};
