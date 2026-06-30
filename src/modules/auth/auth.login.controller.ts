import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';

import * as authService from './auth.service.js';
import { logSecurityEvent, SecurityEvent } from '../../utils/security.logger.js';
import { setAuthCookies } from './auth.utils.js';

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
      provider: 'EMAIL',
    });
    setAuthCookies(res, accessToken, refreshToken);
    res.status(StatusCodes.OK).json({ user });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    if (error.message === 'INVALID_CREDENTIALS') {
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Invalid email or password' });
    }
    next(error);
  }
};
