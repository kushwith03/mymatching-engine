import { Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import db from '../../database/knex.js';
import * as userService from '../user/user.service.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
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

    res.status(StatusCodes.OK).json({ user: { ...user, has_google_linked, verification_details } });
  } catch (error) {
    next(error);
  }
};
