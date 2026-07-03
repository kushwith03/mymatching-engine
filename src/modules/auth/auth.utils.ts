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

const escapeHtml = (unsafe: string) => {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

export const sendDesktopRedirectHtml = (res: Response, deepLink: string, title: string) => {
  const safeTitle = String(title).replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  const safeDeepLink = JSON.stringify(deepLink);
  const escapedDeepLink = String(deepLink).replace(/"/g, '&quot;');

  res.send(`
    <html>
      <body style="font-family: sans-serif; text-align: center; padding-top: 50px; color: #333;">
        <h2>${safeTitle}</h2>
        <p>Redirecting you back to MyMatching...</p>
        <p>You can close this tab if it doesn't close automatically.</p>
        <a href="${escapedDeepLink}" style="display: inline-block; margin-top: 20px; padding: 10px 20px; background-color: #064E3B; color: white; text-decoration: none; border-radius: 5px; font-weight: bold;">Return to App</a>
        <script>
          window.location.href = ${safeDeepLink};
          setTimeout(() => { window.close(); }, 1500);
        </script>
      </body>
    </html>
  `);
};

/**
 * Utility to build a comprehensive user profile.
 * WARNING: This performs multiple database queries. While acceptable for single user fetches (e.g., getMe),
 * this will cause N+1 query issues if used in loops. For list endpoints, use joined queries or DataLoaders.
 */
export const enrichUserProfile = async (user: any) => {
  if (!user || !user.id) return user;

  const [verification, googleIdentity, allVerifications] = await Promise.all([
    user.identity_tier >= 2
      ? db('user_verifications')
          .where({ user_id: user.id, status: 'VERIFIED' })
          .orderBy('verified_at', 'desc')
          .first()
      : Promise.resolve(null),
    db('user_identities').where({ user_id: user.id, provider: 'GOOGLE' }).first(),
    db('user_verifications').where({ user_id: user.id, status: 'VERIFIED' }),
  ]);

  let verification_details = null;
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
      verified_age: meta?.verified_age,
      verified_dob: meta?.verified_dob,
      verified_gender: meta?.verified_gender || 'Not specified',
      verified_masked_id: meta?.verified_masked_id,
    };
  }

  const has_google_linked = !!googleIdentity;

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
