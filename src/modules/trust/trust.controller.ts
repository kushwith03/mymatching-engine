import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import * as trustService from './trust.service.js';
import * as restrictionService from './trust.restriction.service.js';
import db from '../../database/knex.js';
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
    const outcomes = await db('attendance_outcomes')
      .join('activities', 'attendance_outcomes.activity_id', '=', 'activities.id')
      .select('attendance_outcomes.*', 'activities.title as activity_title')
      .where({ user_id: req.user!.id })
      .orderBy('attendance_outcomes.created_at', 'desc');

    res.status(StatusCodes.OK).json({ outcomes });
  } catch (error) {
    next(error);
  }
};
