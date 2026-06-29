import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import * as demoService from './demo.service.js';
import * as userService from '../user/user.service.js';
import logger from '../../utils/logger.js';

export const generateDemoData = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(StatusCodes.FORBIDDEN).json({ error: 'Demo data management is disabled in production' });
    }

    const authUser = req.user;
    if (!authUser || !authUser.id) {
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Not authenticated' });
    }

    const dbUser = await userService.findById(authUser.id);
    if (!dbUser) {
      return res.status(StatusCodes.NOT_FOUND).json({ error: 'User not found' });
    }

    const result = await demoService.generateDemoData(dbUser.username || 'demo');
    res.status(StatusCodes.OK).json(result);
  } catch (error) {
    next(error);
  }
};

export const removeDemoData = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(StatusCodes.FORBIDDEN).json({ error: 'Demo data management is disabled in production' });
    }

    const authUser = req.user;
    if (!authUser || !authUser.id) {
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Not authenticated' });
    }

    const dbUser = await userService.findById(authUser.id);
    if (!dbUser) {
      return res.status(StatusCodes.NOT_FOUND).json({ error: 'User not found' });
    }

    const result = await demoService.removeDemoData();
    res.status(StatusCodes.OK).json(result);
  } catch (error) {
    next(error);
  }
};
