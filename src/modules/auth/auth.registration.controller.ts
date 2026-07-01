import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { z } from 'zod';

import * as authService from './auth.service.js';
import * as identityService from './identity.service.js';
import * as firebaseService from './firebase.service.js';
import { AuthRequest } from '../../middleware/auth.js';
import { logSecurityEvent, SecurityEvent } from '../../utils/security.logger.js';
import { setAuthCookies, enrichUserProfile } from './auth.utils.js';
import { passwordSchema } from '../../utils/validation.schemas.js';

export const firebaseLogin = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { idToken } = req.body;
    if (!idToken) {
      return res.status(StatusCodes.BAD_REQUEST).json({ error: 'idToken is required' });
    }

    const decodedToken = await firebaseService.verifyIdToken(idToken);

    if (!decodedToken.phone_number) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ error: 'Firebase token does not contain a phone number' });
    }

    const user = await identityService.resolveFirebaseIdentity(
      {
        uid: decodedToken.uid,
        phone_number: decodedToken.phone_number,
      },
      req.user?.id,
    );

    const { accessToken, refreshToken } = authService.generateTokens(user.id);
    await authService.storeRefreshToken(user.id, refreshToken);

    logSecurityEvent({
      event: SecurityEvent.LOGIN_SUCCESS,
      userId: user.id,
      ip: req.ip,
      provider: 'FIREBASE',
      reason: 'Phone Linked',
    });

    setAuthCookies(res, accessToken, refreshToken);
    const enrichedUser = await enrichUserProfile(user);
    res.status(StatusCodes.OK).json({ user: enrichedUser });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    if (error instanceof identityService.IdentityError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    next(error);
  }
};

export const requestOTP = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { phone } = req.body;
    const code = authService.generateOTP();
    await authService.storeOTP(phone, code);
    logSecurityEvent({ event: SecurityEvent.OTP_SENT, ip: req.ip, phone });
    res.status(StatusCodes.OK).json({ message: 'OTP sent successfully' });
  } catch (error) {
    next(error);
  }
};

export const linkPhone = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { phone, code } = req.body;
    if (!req.user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: 'Must be logged in to link phone' });
    }

    const user = await authService.linkPhoneToAccount(req.user.id, phone, code);
    if (!user) {
      return res
        .status(StatusCodes.INTERNAL_SERVER_ERROR)
        .json({ error: 'Failed to retrieve updated user' });
    }

    logSecurityEvent({
      event: SecurityEvent.LOGIN_SUCCESS,
      userId: user.id,
      ip: req.ip,
      provider: 'OTP',
      reason: 'Phone Linked',
    });

    const enrichedUser = await enrichUserProfile(user);
    res.status(StatusCodes.OK).json({ user: enrichedUser });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    if (error.message === 'PHONE_COLLISION') {
      return res
        .status(StatusCodes.CONFLICT)
        .json({ error: 'Phone number already associated with another account.' });
    }
    if (error.message === 'INVALID_OTP') {
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Invalid or expired OTP' });
    }
    next(error);
  }
};

export const registerEmail = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, displayName, username, interests } = req.body;

    const validation = passwordSchema.safeParse(password);
    if (!validation.success) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ error: validation.error.issues[0].message });
    }

    const user = await authService.registerWithEmail(
      email,
      password,
      displayName,
      username,
      interests,
      req.ip,
      req.headers['user-agent'],
    );

    if (!user) {
      return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: 'Failed to create user' });
    }

    const { accessToken, refreshToken } = authService.generateTokens(user.id);
    await authService.storeRefreshToken(user.id, refreshToken);

    logSecurityEvent({
      event: SecurityEvent.LOGIN_SUCCESS,
      userId: user.id,
      ip: req.ip,
      provider: 'EMAIL',
      reason: 'Registration',
    });
    setAuthCookies(res, accessToken, refreshToken);
    const enrichedUser = await enrichUserProfile(user);
    res.status(StatusCodes.CREATED).json({ user: enrichedUser });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    if (error.message === 'EMAIL_EXISTS') {
      return res.status(StatusCodes.CONFLICT).json({ error: 'Email already registered.' });
    }
    if (error.message === 'USERNAME_TAKEN') {
      return res.status(StatusCodes.CONFLICT).json({ error: 'Username is already taken.' });
    }
    next(error);
  }
};
