import { Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import * as attendanceService from './attendance.service.js';
import { AuthRequest } from '../../middleware/auth.js';

export const checkIn = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { lat, lng } = req.body;
    const activityId = req.params.id as string;
    const record = await attendanceService.checkInGPS(activityId, req.user!.id, lat, lng);
    res.status(StatusCodes.OK).json({ attendance: record });
  } catch (error) {
    next(error);
  }
};

export const getMyStatus = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const record = await attendanceService.getByActivityAndUser(req.params.id as string, req.user!.id);
    res.status(StatusCodes.OK).json({ attendance: record });
  } catch (error) {
    next(error);
  }
};

export const listActivityAttendance = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const records = await attendanceService.getByActivity(req.params.id as string);
    res.status(StatusCodes.OK).json({ attendance: records });
  } catch (error) {
    next(error);
  }
};

export const hostConfirm = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { reason } = req.body;
    const record = await attendanceService.hostConfirm(req.params.id as string, req.user!.id, reason);
    res.status(StatusCodes.OK).json({ attendance: record });
  } catch (error) {
    next(error);
  }
};
