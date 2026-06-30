import { Response } from 'express';
import db from '../../database/knex.js';

export const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? ('none' as const) : ('lax' as const),
};

export const setAuthCookies = (res: Response, accessToken: string, refreshToken: string) => {
  const accessMaxAge = process.env.NODE_ENV === 'production' ? 15 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000;
  res.cookie('access_token', accessToken, {
    ...COOKIE_OPTIONS,
    maxAge: accessMaxAge,
  });
  res.cookie('refresh_token', refreshToken, {
    ...COOKIE_OPTIONS,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
};

export const clearAuthCookies = (res: Response) => {
  res.clearCookie('access_token', COOKIE_OPTIONS);
  res.clearCookie('refresh_token', COOKIE_OPTIONS);
  res.clearCookie('oauth_state', COOKIE_OPTIONS);
};

export const enrichUserProfile = async (user: any) => {
  if (!user || !user.id) return user;

  let verification_details = null;
  if (user.identity_tier >= 2) {
    const verification = await db('user_verifications')
      .where({ user_id: user.id, status: 'VERIFIED' })
      .orderBy('verified_at', 'desc')
      .first();

    if (verification) {
      let meta: any = {};
      try {
        meta =
          typeof verification.metadata === 'string'
            ? JSON.parse(verification.metadata)
            : verification.metadata;
      } catch (e) {}

      verification_details = {
        status: verification.status,
        provider: verification.provider,
        verified_at: verification.verified_at,
        verified_name: meta?.verified_name,
        verified_age: meta?.verified_age || 25,
        verified_dob: meta?.verified_dob,
        verified_gender: meta?.verified_gender || 'Not specified',
        verified_masked_id: meta?.verified_masked_id,
      };
    }
  }

  const googleIdentity = await db('user_identities')
    .where({ user_id: user.id, provider: 'GOOGLE' })
    .first();
  const has_google_linked = !!googleIdentity;

  const allVerifications = await db('user_verifications').where({
    user_id: user.id,
    status: 'VERIFIED',
  });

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

  return { ...user, has_google_linked, verification_details, verifications_status };
};
