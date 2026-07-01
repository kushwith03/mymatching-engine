import { Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { AuthRequest } from '../../middleware/auth.js';
import * as notificationService from './notification.service.js';

export const listMyNotifications = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
    const offset = req.query.offset ? parseInt(req.query.offset as string) : 0;
    const notifications = await notificationService.listMyNotifications(
      req.user!.id,
      limit,
      offset,
    );
    res.status(StatusCodes.OK).json({ notifications });
  } catch (error) {
    next(error);
  }
};

export const getUnreadCount = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const count = await notificationService.getMyUnreadCount(req.user!.id);
    res.status(StatusCodes.OK).json({ count });
  } catch (error) {
    next(error);
  }
};

export const markRead = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await notificationService.markAsRead(req.params.id, req.user!.id);
    res.status(StatusCodes.OK).json({ status: 'OK' });
  } catch (error) {
    next(error);
  }
};

export const markAllRead = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await notificationService.markAllAsRead(req.user!.id);
    res.status(StatusCodes.OK).json({ status: 'OK' });
  } catch (error) {
    next(error);
  }
};

export const markAllSeen = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await notificationService.markAllAsSeen(req.user!.id);
    res.status(StatusCodes.OK).json({ status: 'OK' });
  } catch (error) {
    next(error);
  }
};
