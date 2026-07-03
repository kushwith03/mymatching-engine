import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { config } from '../../config/index.js';
import { redisClient } from '../../database/redis.js';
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
 * We use JWT for secure state passing, including the PKCE challenge.
 */
const generateStatelessState = (source: string = 'web', codeChallenge?: string) => {
  return jwt.sign(
    { source, codeChallenge },
    config.jwt.refreshSecret,
    { expiresIn: '15m' }
  );
};

const verifyStatelessState = (state: string): any | null => {
  try {
    return jwt.verify(state, config.jwt.refreshSecret);
  } catch (error) {
    return null;
  }
};

export const initiateGoogleOAuth = (req: Request, res: Response) => {
  const source = req.query.source === 'desktop' ? 'desktop' : 'web';
  const codeChallenge = req.query.code_challenge as string | undefined;

  const state = generateStatelessState(source, codeChallenge);
  logger.info(`OAuth Stateless State Generated (Source: ${source}, PKCE: ${!!codeChallenge})`);

  // Force browser to fetch fresh URL (prevents redirect_uri_mismatch caching)
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  const url = googleOAuthService.getAuthorizationUrl(state);
  logger.info(`Redirecting to Google with callback: ${config.google.callbackUrl}`);
  res.redirect(url);
};

const sendDesktopRedirectHtml = (res: Response, deepLink: string, title: string) => {
  res.send(`
    <html>
      <body style="font-family: sans-serif; text-align: center; padding-top: 50px; color: #333;">
        <h2>${title}</h2>
        <p>Redirecting you back to MyMatching...</p>
        <p>You can close this tab if it doesn't close automatically.</p>
        <script>
          window.location.href = "${deepLink}";
          setTimeout(() => { window.close(); }, 1500);
        </script>
      </body>
    </html>
  `);
};

export const googleCallback = async (req: Request, res: Response, next: NextFunction) => {
  let redirectBase = \`\${config.frontendUrl}/auth/login\`;
  try {
    const { code, state, error } = req.query;

    logger.info(
      \`OAuth Callback Received - State: \${state ? (state as string).substring(0, 12) : 'MISSING'}...\`,
    );

    let source = 'web';
    let codeChallenge: string | undefined;
    let decodedState: any = null;

    if (state) {
      decodedState = verifyStatelessState(state as string);
      if (decodedState && decodedState.source) {
        source = decodedState.source;
        codeChallenge = decodedState.codeChallenge;
      }
    }
    if (source === 'desktop') {
      redirectBase = 'mymatching://auth';
    }

    if (error) {
      logger.warn(\`Google OAuth error from provider: \${error}\`);
      logSecurityEvent({
        event: SecurityEvent.LOGIN_FAILURE,
        ip: req.ip,
        provider: 'GOOGLE',
        reason: \`Provider error: \${error}\`,
      });
      const errUrl = \`\${redirectBase}?error=\${encodeURIComponent('Google authentication failed.')}\`;
      return source === 'desktop' ? sendDesktopRedirectHtml(res, errUrl, 'Authentication Failed') : res.redirect(errUrl);
    }

    // 1. Stateless State Verification (Bypasses cookie blocking)
    if (!decodedState) {
      logger.warn(\`OAuth state validation failed logic. State present: \${!!state}\`);
      logSecurityEvent({
        event: SecurityEvent.LOGIN_FAILURE,
        ip: req.ip,
        provider: 'GOOGLE',
        reason: 'Invalid stateless security state',
      });
      const errUrl = \`\${redirectBase}?error=\${encodeURIComponent('Invalid security state. Please try again.')}\`;
      return source === 'desktop' ? sendDesktopRedirectHtml(res, errUrl, 'Authentication Failed') : res.redirect(errUrl);
    }

    if (!code) {
      logSecurityEvent({
        event: SecurityEvent.LOGIN_FAILURE,
        ip: req.ip,
        provider: 'GOOGLE',
        reason: 'Missing authorization code',
      });
      const errUrl = \`\${redirectBase}?error=\${encodeURIComponent('No authorization code provided.')}\`;
      return source === 'desktop' ? sendDesktopRedirectHtml(res, errUrl, 'Authentication Failed') : res.redirect(errUrl);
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
          logger.warn(\`JWT contains non-existent user ID: \${decodedUserId}. Ignoring token.\`);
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

    logger.info(\`OAuth Success - User: \${user.id}. Source: \${source}\`);

    // 6. Redirect to Frontend Dashboard or Desktop App
    if (source === 'desktop') {
      const exchangeToken = crypto.randomBytes(32).toString('hex');
      const payload = JSON.stringify({ accessToken, refreshToken, codeChallenge });
      await redisClient.setEx(\`desktop_exchange:\${exchangeToken}\`, 300, payload);
      const deepLink = \`mymatching://auth?exchangeToken=\${exchangeToken}\`;
      return sendDesktopRedirectHtml(res, deepLink, 'Login Successful!');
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
        reason: \`Identity error: \${error.message}\`,
      });
      const errUrl = \`\${redirectBase}?error=\${encodeURIComponent(error.message)}\`;
      return source === 'desktop' ? sendDesktopRedirectHtml(res, errUrl, 'Authentication Failed') : res.redirect(errUrl);
    }
    logger.error('Google callback exception:', error);
    const errUrl = \`\${redirectBase}?error=\${encodeURIComponent('An unexpected error occurred during authentication.')}\`;
    return source === 'desktop' ? sendDesktopRedirectHtml(res, errUrl, 'Authentication Failed') : res.redirect(errUrl);
  }
};

export const exchangeDesktopToken = async (req: Request, res: Response) => {
  try {
    const { exchangeToken, code_verifier } = req.body;
    if (!exchangeToken || !code_verifier) {
      return res.status(StatusCodes.BAD_REQUEST).json({ error: 'Missing exchange parameters' });
    }

    const redisKey = `desktop_exchange:${exchangeToken}`;
    const payloadStr = await redisClient.get(redisKey);
    if (!payloadStr) {
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Invalid or expired exchange token' });
    }

    // Delete token immediately (single-use)
    await redisClient.del(redisKey);

    const payload = JSON.parse(payloadStr);
    const { accessToken, refreshToken, codeChallenge } = payload;

    if (codeChallenge) {
      const hash = crypto.createHash('sha256').update(code_verifier).digest('hex');
      if (hash !== codeChallenge) {
        logSecurityEvent({
          event: SecurityEvent.LOGIN_FAILURE,
          ip: req.ip,
          provider: 'GOOGLE',
          reason: 'PKCE challenge verification failed',
        });
        return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'PKCE verification failed' });
      }
    }

    res.status(StatusCodes.OK).json({ accessToken, refreshToken });
  } catch (error) {
    logger.error('Desktop exchange error:', error);
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: 'Exchange failed' });
  }
};
