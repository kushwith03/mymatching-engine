import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import db from '../../database/knex.js';
import * as authService from './auth.service.js';
import * as userService from '../user/user.service.js';
import { AuthRequest } from '../../middleware/auth.js';
import { logSecurityEvent, SecurityEvent } from '../../utils/security.logger.js';
import { setAuthCookies, clearAuthCookies, COOKIE_OPTIONS } from './auth.utils.js';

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

export const verifyOTP = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { phone, code } = req.body;
    if (!(await authService.verifyOTP(phone, code))) {
      logSecurityEvent({
        event: SecurityEvent.OTP_VERIFICATION_FAILURE,
        ip: req.ip,
        phone,
        reason: 'Invalid OTP',
      });
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Invalid or expired OTP' });
    }

    const user = await authService.resolveOTPUser(
      phone,
      req.user?.id,
      req.ip,
      req.headers['user-agent'],
    );
    if (!user) throw new Error('Failed to resolve user');

    const { accessToken, refreshToken } = authService.generateTokens(user.id);
    await authService.storeRefreshToken(user.id, refreshToken);

    logSecurityEvent({
      event: SecurityEvent.LOGIN_SUCCESS,
      userId: user.id,
      ip: req.ip,
      provider: 'OTP',
    });
    setAuthCookies(res, accessToken, refreshToken);
    res.status(StatusCodes.OK).json({ user });
  } catch (error: any) {
    if (error.message === 'PHONE_COLLISION') {
      logSecurityEvent({
        event: SecurityEvent.LOGIN_FAILURE,
        ip: req.ip,
        phone: req.body.phone,
        reason: 'Collision',
      });
      return res
        .status(StatusCodes.CONFLICT)
        .json({ error: 'Phone number already associated with another account.' });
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
    res.status(StatusCodes.OK).json({ user: { ...user, verification_details } });
  } catch (error) {
    next(error);
  }
};
