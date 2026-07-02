import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import crypto from 'crypto';
import { config } from '../../config/index.js';
import * as googleOAuthService from './google.oauth.service.js';
import * as identityService from './identity.service.js';
import * as authService from './auth.service.js';
import * as userService from '../user/user.service.js';
import logger from '../../utils/logger.js';
import { verifyTokenQuietly } from '../../utils/jwt.js';
import db from '../../database/knex.js';
import { logSecurityEvent, SecurityEvent } from '../../utils/security.logger.js';
import { setAuthCookies } from './auth.utils.js';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? ('none' as const) : ('lax' as const),
};

/**
 * Creates a stateless signed state to prevent CSRF without relying on cookies.
 * We use the server's refresh secret as a salt and a timestamp for expiry.
 */
const generateStatelessState = (source: string = 'web') => {
  const timestamp = Date.now();
  const nonce = crypto.randomBytes(16).toString('hex');
  const payload = `${timestamp}:${nonce}:${source}`;
  const signature = crypto
    .createHmac('sha256', config.jwt.refreshSecret)
    .update(payload)
    .digest('hex');
  return `${payload}:${signature}`;
};

const verifyStatelessState = (state: string): string | null => {
  try {
    const parts = state.split(':');
    if (parts.length !== 4) return null;

    const [timestamp, nonce, source, signature] = parts;
    const payload = `${timestamp}:${nonce}:${source}`;
    const expectedSignature = crypto
      .createHmac('sha256', config.jwt.refreshSecret)
      .update(payload)
      .digest('hex');

    if (signature !== expectedSignature) return null;

    // State expires after 15 minutes
    const age = Date.now() - parseInt(timestamp);
    if (age > 15 * 60 * 1000) return null;

    return source;
  } catch (error) {
    return null;
  }
};

export const initiateGoogleOAuth = (req: Request, res: Response) => {
  const source = req.query.source === 'desktop' ? 'desktop' : 'web';
  const state = generateStatelessState(source);
  logger.info(`OAuth Stateless State Generated: ${state.substring(0, 12)}... (Source: ${source})`);

  // Force browser to fetch fresh URL (prevents redirect_uri_mismatch caching)
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  const url = googleOAuthService.getAuthorizationUrl(state);
  logger.info(`Redirecting to Google with callback: ${config.google.callbackUrl}`);
  res.redirect(url);
};

export const googleCallback = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { code, state, error } = req.query;

    logger.info(
      `OAuth Callback Received - State: ${state ? (state as string).substring(0, 12) : 'MISSING'}...`,
    );

    let source = 'web';
    if (state) {
      const parsedSource = verifyStatelessState(state as string);
      if (parsedSource) source = parsedSource;
    }
    const redirectBase = source === 'desktop' ? 'mymatching://auth' : `${config.frontendUrl}/auth/login`;

    if (error) {
      logger.warn(`Google OAuth error from provider: ${error}`);
      logSecurityEvent({
        event: SecurityEvent.LOGIN_FAILURE,
        ip: req.ip,
        provider: 'GOOGLE',
        reason: `Provider error: ${error}`,
      });
      return res.redirect(
        `${redirectBase}?error=${encodeURIComponent('Google authentication failed.')}`,
      );
    }

    // 1. Stateless State Verification (Bypasses cookie blocking)
    if (!state || !verifyStatelessState(state as string)) {
      logger.warn(`OAuth state validation failed logic. State present: ${!!state}`);
      logSecurityEvent({
        event: SecurityEvent.LOGIN_FAILURE,
        ip: req.ip,
        provider: 'GOOGLE',
        reason: 'Invalid stateless security state',
      });
      return res.redirect(
        `${redirectBase}?error=${encodeURIComponent('Invalid security state. Please try again.')}`,
      );
    }

    if (!code) {
      logSecurityEvent({
        event: SecurityEvent.LOGIN_FAILURE,
        ip: req.ip,
        provider: 'GOOGLE',
        reason: 'Missing authorization code',
      });
      return res.redirect(
        `${redirectBase}?error=${encodeURIComponent('No authorization code provided.')}`,
      );
    }

    // 2. Token Exchange & Validation
    const profile = await googleOAuthService.exchangeCodeForProfile(code as string);

    // 3. Determine if Linking Mode (is user currently authenticated via internal JWT?)
    let currentUserId: string | undefined;
    const internalAccessToken = req.cookies.access_token;
    if (internalAccessToken) {
      const decodedUserId = verifyTokenQuietly(internalAccessToken, config.jwt.accessSecret);
      if (decodedUserId) {
        const userExists = await userService.exists(decodedUserId);
        if (userExists) {
          currentUserId = decodedUserId;
        } else {
          logger.warn(`JWT contains non-existent user ID: ${decodedUserId}. Ignoring token.`);
        }
      }
    }

    // 4. Resolve Identity (Enforces all collision and trust policies)
    const user = await identityService.resolveGoogleIdentity(profile, currentUserId);

    // 5. Issue Internal Tokens
    const { accessToken, refreshToken } = authService.generateTokens(user.id);
    await authService.storeRefreshToken(user.id, refreshToken);

    // 5.5 Automatically record acceptance of all active required policies
    try {
      const activeRequiredPolicies = await db('policies').where({
        is_active: true,
        policy_scope: 'GLOBAL_REQUIRED',
      });

      const agreements = activeRequiredPolicies.map((policy: any) => ({
        user_id: user.id,
        policy_id: policy.id,
        policy_version: policy.version,
        ip_address: req.ip,
        user_agent: req.headers['user-agent'],
      }));

      if (agreements.length > 0) {
        await db('user_agreements')
          .insert(agreements)
          .onConflict(['user_id', 'policy_id', 'policy_version'])
          .ignore();
      }
    } catch (agreementError) {
      logger.error('Failed to automatically record agreements in Google OAuth', agreementError);
      // We don't block the login for this, but it's a concern
    }

    logSecurityEvent({
      event: SecurityEvent.LOGIN_SUCCESS,
      userId: user.id,
      ip: req.ip,
      provider: 'GOOGLE',
    });

    logger.info(`OAuth Success - User: ${user.id}. Source: ${source}`);

    // 6. Redirect to Frontend Dashboard or Desktop App
    if (source === 'desktop') {
      res.redirect(`mymatching://auth?accessToken=${accessToken}&refreshToken=${refreshToken}`);
    } else {
      setAuthCookies(res, accessToken, refreshToken);
      res.redirect(config.frontendUrl);
    }
  } catch (error: any) {
    if (error instanceof identityService.IdentityError) {
      // 409 and 403 explicit handling mapped back to frontend UI
      logSecurityEvent({
        event: SecurityEvent.LOGIN_FAILURE,
        ip: req.ip,
        provider: 'GOOGLE',
        reason: `Identity error: ${error.message}`,
      });
      return res.redirect(
        `${redirectBase}?error=${encodeURIComponent(error.message)}`,
      );
    }
    logger.error('Google callback exception:', error);
    return res.redirect(
      `${redirectBase}?error=${encodeURIComponent('An unexpected error occurred during authentication.')}`,
    );
  }
};
