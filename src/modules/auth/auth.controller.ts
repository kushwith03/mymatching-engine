import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { z } from 'zod';

const passwordSchema = z.string()
  .min(8, 'Password must be at least 8 characters long')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[\W_]/, 'Password must contain at least one special character');
import db from '../../database/knex.js';
import * as authService from './auth.service.js';
import * as userService from '../user/user.service.js';
import * as identityService from './identity.service.js';
import * as firebaseService from './firebase.service.js';
import { AuthRequest } from '../../middleware/auth.js';
import { logSecurityEvent, SecurityEvent } from '../../utils/security.logger.js';
import { setAuthCookies, clearAuthCookies, COOKIE_OPTIONS } from './auth.utils.js';

export const firebaseLogin = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { idToken } = req.body;
    if (!idToken) {
      return res.status(StatusCodes.BAD_REQUEST).json({ error: 'idToken is required' });
    }

    const decodedToken = await firebaseService.verifyIdToken(idToken);
    
    if (!decodedToken.phone_number) {
      return res.status(StatusCodes.BAD_REQUEST).json({ error: 'Firebase token does not contain a phone number' });
    }

    const user = await identityService.resolveFirebaseIdentity({
      uid: decodedToken.uid,
      phone_number: decodedToken.phone_number,
    }, req.user?.id);

    const { accessToken, refreshToken } = authService.generateTokens(user.id);
    await authService.storeRefreshToken(user.id, refreshToken);

    logSecurityEvent({
      event: SecurityEvent.LOGIN_SUCCESS,
      userId: user.id,
      ip: req.ip,
      provider: 'FIREBASE',
      reason: 'Phone Linked'
    });
    
    setAuthCookies(res, accessToken, refreshToken);
    res.status(StatusCodes.OK).json({ user });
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
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Must be logged in to link phone' });
    }

    const user = await authService.linkPhoneToAccount(req.user.id, phone, code);
    if (!user) {
      return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: 'Failed to retrieve updated user' });
    }
    
    logSecurityEvent({
      event: SecurityEvent.LOGIN_SUCCESS,
      userId: user.id,
      ip: req.ip,
      provider: 'OTP',
      reason: 'Phone Linked'
    });
    
    res.status(StatusCodes.OK).json({ user });
  } catch (error: any) {
    if (error.message === 'PHONE_COLLISION') {
      return res.status(StatusCodes.CONFLICT).json({ error: 'Phone number already associated with another account.' });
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
      return res.status(StatusCodes.BAD_REQUEST).json({ error: validation.error.issues[0].message });
    }

    const user = await authService.registerWithEmail(
      email, 
      password, 
      displayName,
      username,
      interests,
      req.ip,
      req.headers['user-agent']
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
      reason: 'Registration'
    });
    setAuthCookies(res, accessToken, refreshToken);
    res.status(StatusCodes.CREATED).json({ user });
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

export const loginEmail = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;
    const user = await authService.loginWithEmail(email, password);
    
    const { accessToken, refreshToken } = authService.generateTokens(user.id);
    await authService.storeRefreshToken(user.id, refreshToken);

    logSecurityEvent({
      event: SecurityEvent.LOGIN_SUCCESS,
      userId: user.id,
      ip: req.ip,
      provider: 'EMAIL'
    });
    setAuthCookies(res, accessToken, refreshToken);
    res.status(StatusCodes.OK).json({ user });
  } catch (error: any) {
    if (error.message === 'INVALID_CREDENTIALS') {
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Invalid email or password' });
    }
    next(error);
  }
};

export const refresh = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies.refresh_token;
    if (!token)
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Refresh token missing' });

    try {
      const userId = await authService.verifyRefreshToken(token);
      if (!userId) return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Invalid token' });

      await authService.revokeRefreshToken(token);
      const { accessToken, refreshToken } = authService.generateTokens(userId);
      await authService.storeRefreshToken(userId, refreshToken);

      logSecurityEvent({ event: SecurityEvent.TOKEN_REFRESH, userId, ip: req.ip });
      setAuthCookies(res, accessToken, refreshToken);
      res.status(StatusCodes.OK).json({ message: 'Token refreshed' });
    } catch (verifyError) {
      if (verifyError instanceof authService.TokenReuseError) {
        logSecurityEvent({
          event: SecurityEvent.TOKEN_REUSE_DETECTED,
          userId: verifyError.userId,
          ip: req.ip,
        });
        await authService.revokeAllUserSessions(verifyError.userId);
        clearAuthCookies(res);
        return res
          .status(StatusCodes.UNAUTHORIZED)
          .json({ error: 'Session invalidated. Please login again.' });
      }
      throw verifyError;
    }
  } catch (error) {
    next(error);
  }
};

export const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies.refresh_token;
    if (token) {
      try {
        const userId = await authService.verifyRefreshToken(token);
        if (userId) logSecurityEvent({ event: SecurityEvent.LOGOUT, userId, ip: req.ip });
      } catch (e) {}
      await authService.revokeRefreshToken(token);
    }
    clearAuthCookies(res);
    res.status(StatusCodes.OK).json({ message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
};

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

export const forgotPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(StatusCodes.BAD_REQUEST).json({ error: 'Email is required' });
    }

    await authService.generatePasswordResetToken(email);

    res.status(StatusCodes.OK).json({ message: 'If that email is in our system, we have sent a reset link.' });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token, newPassword } = req.body;
    
    if (!token || !newPassword) {
      return res.status(StatusCodes.BAD_REQUEST).json({ error: 'Token and new password are required' });
    }

    const validation = passwordSchema.safeParse(newPassword);
    if (!validation.success) {
      return res.status(StatusCodes.BAD_REQUEST).json({ error: validation.error.issues[0].message });
    }

    await authService.executePasswordReset(token, newPassword);

    logSecurityEvent({
      event: SecurityEvent.PASSWORD_CHANGE,
      ip: req.ip,
    });

    res.status(StatusCodes.OK).json({ message: 'Password has been reset successfully. Please log in with your new password.' });
  } catch (error: any) {
    if (error.message === 'INVALID_TOKEN') {
      return res.status(StatusCodes.BAD_REQUEST).json({ error: 'Invalid or expired password reset token' });
    }
    next(error);
  }
};

