import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import crypto from 'crypto';
import { config } from '../../config/index.js';
import * as googleOAuthService from './google.oauth.service.js';
import * as identityService from './identity.service.js';
import * as authService from './auth.service.js';
import logger from '../../utils/logger.js';
import { verifyTokenQuietly } from '../../utils/jwt.js';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' as const : 'lax' as const,
};

export const initiateGoogleOAuth = (req: Request, res: Response) => {
  // Generate secure state to prevent CSRF
  const state = crypto.randomBytes(32).toString('hex');
  
  // LOG: State generation
  logger.info(`OAuth state generated: ${state.substring(0, 8)}...`);

  // Store state in a short-lived, httpOnly cookie
  res.cookie('oauth_state', state, {
    ...COOKIE_OPTIONS,
    maxAge: 10 * 60 * 1000, // 10 minutes
  });

  const url = googleOAuthService.getAuthorizationUrl(state);
  res.redirect(url);
};

export const googleCallback = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { code, state, error } = req.query;

    // LOG: Incoming state comparison
    const storedState = req.cookies.oauth_state;
    logger.info(`OAuth Callback Check - Received: ${state ? (state as string).substring(0, 8) : 'MISSING'}..., Stored: ${storedState ? storedState.substring(0, 8) : 'MISSING'}...`);

    if (error) {
      logger.warn(`Google OAuth error from provider: ${error}`);
      return res.redirect(`${config.frontendUrl}/auth/login?error=${encodeURIComponent('Google authentication failed.')}`);
    }

    // 1. CSRF State Verification
    if (!state || state !== storedState) {
      logger.warn(`Google OAuth state mismatch. Query: ${!!state}, Cookie: ${!!storedState}`);
      return res.redirect(`${config.frontendUrl}/auth/login?error=${encodeURIComponent('Invalid security state. Please try again.')}`);
    }
    res.clearCookie('oauth_state');

    if (!code) {
      return res.redirect(`${config.frontendUrl}/auth/login?error=${encodeURIComponent('No authorization code provided.')}`);
    }

    // 2. Token Exchange & Validation
    const profile = await googleOAuthService.exchangeCodeForProfile(code as string);

    // 3. Determine if Linking Mode (is user currently authenticated via internal JWT?)
    let currentUserId: string | undefined;
    const internalAccessToken = req.cookies.access_token;
    if (internalAccessToken) {
      currentUserId = verifyTokenQuietly(internalAccessToken, config.jwt.accessSecret);
    }

    // 4. Resolve Identity (Enforces all collision and trust policies)
    const user = await identityService.resolveGoogleIdentity(profile, currentUserId);

    // 5. Issue Internal Tokens
    const { accessToken, refreshToken } = authService.generateTokens(user.id);
    await authService.storeRefreshToken(user.id, refreshToken);

    res.cookie('access_token', accessToken, COOKIE_OPTIONS);
    res.cookie('refresh_token', refreshToken, {
      ...COOKIE_OPTIONS,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    // 6. Redirect to Frontend Dashboard
    res.redirect(config.frontendUrl);

  } catch (error: any) {
    if (error instanceof identityService.IdentityError) {
      // 409 and 403 explicit handling mapped back to frontend UI
      return res.redirect(`${config.frontendUrl}/auth/login?error=${encodeURIComponent(error.message)}`);
    }
    logger.error('Google callback exception:', error);
    return res.redirect(`${config.frontendUrl}/auth/login?error=${encodeURIComponent('An unexpected error occurred during authentication.')}`);
  }
};
