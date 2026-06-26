import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { z } from 'zod';

import * as authService from './auth.service.js';
import { logSecurityEvent, SecurityEvent } from '../../utils/security.logger.js';

const passwordSchema = z.string()
  .min(8, 'Password must be at least 8 characters long')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[\W_]/, 'Password must contain at least one special character');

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
