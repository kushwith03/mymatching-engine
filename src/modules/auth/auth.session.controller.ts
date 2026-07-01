import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';

import * as authService from './auth.service.js';
import { logSecurityEvent, SecurityEvent } from '../../utils/security.logger.js';
import { setAuthCookies, clearAuthCookies } from './auth.utils.js';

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
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (e) {}
      await authService.revokeRefreshToken(token);
    }
    clearAuthCookies(res);
    res.status(StatusCodes.OK).json({ message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
};
