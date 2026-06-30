import { Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import * as attendanceService from './attendance.service.js';
import * as activityService from '../activity/activity.service.js';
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

export const checkInPIN = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { pin } = req.body;
    const activityId = req.params.id as string;

    if (!pin) {
      return res.status(StatusCodes.BAD_REQUEST).json({ error: 'PIN is required' });
    }

    const record = await attendanceService.checkInPIN(activityId, req.user!.id, pin);
    res.status(StatusCodes.OK).json({ attendance: record });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    if (error.message === 'Invalid check-in PIN') {
      import('../../utils/security.logger.js').then(({ logSecurityEvent, SecurityEvent }) => {
        logSecurityEvent({
          event: SecurityEvent.PIN_CHECK_IN_FAILURE,
          userId: req.user!.id,
          ip: req.ip,
          reason: 'Invalid PIN entered for activity ' + req.params.id,
        });
      });
      return res.status(StatusCodes.BAD_REQUEST).json({ error: error.message });
    }
    if (error.message.includes('not active') || error.message.includes('approved')) {
      return res.status(StatusCodes.BAD_REQUEST).json({ error: error.message });
    }
    next(error);
  }
};

export const getMyStatus = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const record = await attendanceService.getByActivityAndUser(
      req.params.id as string,
      req.user!.id,
    );
    res.status(StatusCodes.OK).json({ attendance: record });
  } catch (error) {
    next(error);
  }
};

export const listActivityAttendance = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const activity = await activityService.findById(req.params.id as string, true);
    if (!activity) {
      return res.status(StatusCodes.NOT_FOUND).json({ error: 'Activity not found' });
    }

    if (activity.host_id !== req.user!.id) {
      return res
        .status(StatusCodes.FORBIDDEN)
        .json({ error: 'Only the host can view attendance records' });
    }

    const records = await attendanceService.getByActivity(req.params.id as string);
    res.status(StatusCodes.OK).json({ attendance: records });
  } catch (error) {
    next(error);
  }
};

export const hostConfirm = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { participationId, reason } = req.body;

    if (!participationId) {
      return res.status(StatusCodes.BAD_REQUEST).json({ error: 'participationId is required' });
    }

    const record = await attendanceService.hostConfirm(
      req.params.id as string,
      participationId,
      req.user!.id,
      reason,
    );
    res.status(StatusCodes.OK).json({ attendance: record });
  } catch (error) {
    next(error);
  }
};
