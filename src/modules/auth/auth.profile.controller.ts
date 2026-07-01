import { Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import * as userService from '../user/user.service.js';
import { enrichUserProfile } from './auth.utils.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const getMe = async (req: any, res: Response, next: NextFunction) => {
  try {
    const user = await userService.findById(req.user.id);
    if (!user) return res.status(StatusCodes.NOT_FOUND).json({ error: 'User not found' });

    const enrichedUser = await enrichUserProfile(user);
    res.status(StatusCodes.OK).json({ user: enrichedUser });
  } catch (error) {
    next(error);
  }
};
