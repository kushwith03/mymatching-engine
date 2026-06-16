import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import * as trustService from './trust.service.js';
import * as restrictionService from './trust.restriction.service.js';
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

export const getUserTrustHistory = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const history = await trustService.getTrustHistory(req.params.userId as string);
    res.status(StatusCodes.OK).json({ history });
  } catch (error) {
    next(error);
  }
};

export const getUserTrustProfile = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const profile = await trustService.getTrustProfile(req.params.userId as string, req.user?.id);
    res.status(StatusCodes.OK).json({ profile });
  } catch (error) {
    next(error);
  }
};

export const getUserTrustProfileByUsername = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const profile = await trustService.getTrustProfileByUsername(
      req.params.username as string,
      req.user?.id,
    );
    res.status(StatusCodes.OK).json({ profile });
  } catch (error) {
    next(error);
  }
};

export const getMyRestrictions = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const restrictions = await restrictionService.getActiveRestrictions(req.user!.id);
    res.status(StatusCodes.OK).json({ restrictions });
  } catch (error) {
    next(error);
  }
};

export const getMyOutcomes = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const outcomes = await trustService.getMyOutcomes(req.user!.id);
    res.status(StatusCodes.OK).json({ outcomes });
  } catch (error) {
    next(error);
  }
};

export const getUserOutcomes = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const outcomes = await trustService.getMyOutcomes(req.params.userId as string);
    res.status(StatusCodes.OK).json({ outcomes });
  } catch (error) {
    next(error);
  }
};

export const getUserRestrictions = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const restrictions = await restrictionService.getActiveRestrictions(
      req.params.userId as string,
    );
    res.status(StatusCodes.OK).json({ restrictions });
  } catch (error) {
    next(error);
  }
};
