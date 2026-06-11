import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import * as authService from './auth.service.js';
import * as userService from '../user/user.service.js';
import * as trustService from '../trust/trust.service.js';
import { TrustEventType } from '../trust/trust.types.js';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' as const : 'lax' as const,
};

export const requestOTP = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { phone } = req.body;
    const code = authService.generateOTP();
    await authService.storeOTP(phone, code);
    
    res.status(StatusCodes.OK).json({ message: 'OTP sent successfully' });
  } catch (error) {
    next(error);
  }
};

export const verifyOTP = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { phone, code } = req.body;
    const isValid = await authService.verifyOTP(phone, code);

    if (!isValid) {
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Invalid or expired OTP' });
    }

    let user = await userService.findByPhoneNumber(phone);
    if (!user) {
      user = await userService.create(phone);
      await trustService.logTrustEvent({
        user_id: user.id,
        event_type: TrustEventType.ACCOUNT_CREATED,
        points_delta: 0,
        reason: 'Welcome to MyMatching',
      });
    }

    const { accessToken, refreshToken } = authService.generateTokens(user.id);
    await authService.storeRefreshToken(user.id, refreshToken);

    res.cookie('access_token', accessToken, COOKIE_OPTIONS);
    res.cookie('refresh_token', refreshToken, {
      ...COOKIE_OPTIONS,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(StatusCodes.OK).json({ user });
  } catch (error) {
    next(error);
  }
};

export const refresh = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies.refresh_token;
    if (!token) {
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Refresh token missing' });
    }

    const userId = await authService.verifyRefreshToken(token);
    if (!userId) {
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Invalid refresh token' });
    }

    // Rotate tokens
    await authService.revokeRefreshToken(token);
    const { accessToken, refreshToken } = authService.generateTokens(userId);
    await authService.storeRefreshToken(userId, refreshToken);

    res.cookie('access_token', accessToken, COOKIE_OPTIONS);
    res.cookie('refresh_token', refreshToken, {
      ...COOKIE_OPTIONS,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(StatusCodes.OK).json({ message: 'Token refreshed' });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies.refresh_token;
    if (token) {
      await authService.revokeRefreshToken(token);
    }

    res.clearCookie('access_token');
    res.clearCookie('refresh_token');
    res.status(StatusCodes.OK).json({ message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req: any, res: Response, next: NextFunction) => {
  try {
    const user = await userService.findById(req.user.id);
    if (!user) {
      return res.status(StatusCodes.NOT_FOUND).json({ error: 'User not found' });
    }
    res.status(StatusCodes.OK).json({ user });
  } catch (error) {
    next(error);
  }
};
