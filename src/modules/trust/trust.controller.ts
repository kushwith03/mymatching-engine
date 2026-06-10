import { Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import * as trustService from './trust.service.js';
import { AuthRequest } from '../../middleware/auth.js';

export const getMyTrustProfile = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const profile = await trustService.getTrustProfile(req.user!.id);
    res.status(StatusCodes.OK).json({ profile });
  } catch (error) {
    next(error);
  }
};

export const getMyTrustHistory = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const history = await trustService.getTrustHistory(req.user!.id);
    res.status(StatusCodes.OK).json({ history });
  } catch (error) {
    next(error);
  }
};

export const getUserTrustProfile = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const profile = await trustService.getTrustProfile(req.params.userId as string);
    res.status(StatusCodes.OK).json({ profile });
  } catch (error) {
    next(error);
  }
};
