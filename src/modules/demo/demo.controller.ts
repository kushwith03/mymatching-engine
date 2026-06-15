import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import * as demoService from './demo.service.js';
import * as userService from '../user/user.service.js';
import logger from '../../utils/logger.js';

export const generateDemoData = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authUser = (req as any).user;
    if (!authUser || !authUser.id) {
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Not authenticated' });
    }
    
    const dbUser = await userService.findById(authUser.id);
    if (!dbUser || dbUser.username !== 'kushwith_03') {
      logger.warn(`Unauthorized demo data generation attempt by user id: ${authUser.id}`);
      return res.status(StatusCodes.FORBIDDEN).json({ error: 'Not authorized for demo actions' });
    }

    const result = await demoService.generateDemoData(dbUser.username);
    res.status(StatusCodes.OK).json(result);
  } catch (error) {
    next(error);
  }
};

export const removeDemoData = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authUser = (req as any).user;
    if (!authUser || !authUser.id) {
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: 'Not authenticated' });
    }
    
    const dbUser = await userService.findById(authUser.id);
    if (!dbUser || dbUser.username !== 'kushwith_03') {
      logger.warn(`Unauthorized demo data removal attempt by user id: ${authUser.id}`);
      return res.status(StatusCodes.FORBIDDEN).json({ error: 'Not authorized for demo actions' });
    }

    const result = await demoService.removeDemoData();
    res.status(StatusCodes.OK).json(result);
  } catch (error) {
    next(error);
  }
};
