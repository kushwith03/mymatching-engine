import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { StatusCodes } from 'http-status-codes';
import { config } from '../config/index.js';
import * as Sentry from '@sentry/node';

export interface AuthRequest extends Request {
  user?: {
    id: string;
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  params: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  query: any;
}

export const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.cookies.access_token;

  if (!token) {
    return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Authentication required' });
  }

  try {
    const payload = jwt.verify(token, config.jwt.accessSecret) as { sub: string };
    req.user = { id: payload.sub };
    Sentry.setUser({ id: payload.sub });
    next();
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (error) {
    return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Invalid or expired access token' });
  }
};

export const optionalAuth = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.cookies.access_token;

  if (!token) {
    return next();
  }

  try {
    const payload = jwt.verify(token, config.jwt.accessSecret) as { sub: string };
    req.user = { id: payload.sub };
    Sentry.setUser({ id: payload.sub });
    next();
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (error) {
    // If token is invalid/expired, we just treat them as unauthenticated
    next();
  }
};
