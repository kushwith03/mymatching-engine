import { OAuth2Client } from 'google-auth-library';
import { config } from '../../config/index.js';
import logger from '../../utils/logger.js';
import { GoogleProfile } from './identity.service.js';

const oAuth2Client = new OAuth2Client(
  config.google.clientId,
  config.google.clientSecret,
  config.google.callbackUrl
);

export const getAuthorizationUrl = (state: string) => {
  return oAuth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: [
      'https://www.googleapis.com/auth/userinfo.profile',
      'https://www.googleapis.com/auth/userinfo.email',
      'openid'
    ],
    state,
    prompt: 'consent',
  });
};

export const exchangeCodeForProfile = async (code: string): Promise<GoogleProfile> => {
  try {
    const { tokens } = await oAuth2Client.getToken(code);
    
    // Explicitly verify the ID token. google-auth-library verifies iss, aud, exp.
    if (!tokens.id_token) {
      throw new Error('No ID token returned from Google.');
    }

    const ticket = await oAuth2Client.verifyIdToken({
      idToken: tokens.id_token,
      audience: config.google.clientId,
    });

    const payload = ticket.getPayload();
    if (!payload) {
      throw new Error('Failed to parse Google ID token payload.');
    }

    return {
      id: payload.sub,
      email: payload.email || null,
      email_verified: payload.email_verified || false,
      name: payload.name || null,
      picture: payload.picture || null,
    };
  } catch (error) {
    logger.error('Google OAuth token exchange failed', error);
    throw new Error('Authentication with Google failed.');
  }
};
