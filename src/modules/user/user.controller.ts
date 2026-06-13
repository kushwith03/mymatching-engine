import { Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { AuthRequest } from '../../middleware/auth.js';
import * as userService from './user.service.js';

export const reportUser = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const report = await userService.reportUser(req.user!.id, req.body);
    res.status(StatusCodes.CREATED).json({ success: true, report });
  } catch (error) {
    next(error);
  }
};

export const blockUser = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { blocked_user_id } = req.body;
    const block = await userService.blockUser(req.user!.id, blocked_user_id);
    res.status(StatusCodes.CREATED).json({ success: true, block });
  } catch (error) {
    next(error);
  }
};

export const unblockUser = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { blocked_user_id } = req.params;
    await userService.unblockUser(req.user!.id, blocked_user_id);
    res.status(StatusCodes.OK).json({ success: true });
  } catch (error) {
    next(error);
  }
};

export const listBlocks = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const blocks = await userService.listBlockedUsers(req.user!.id);
    res.status(StatusCodes.OK).json({ blocks });
  } catch (error) {
    next(error);
  }
};
