// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import * as friendService from './friend.service.js';
import { AuthRequest } from '../../middleware/auth.js';

export const getFriends = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const friends = await friendService.getFriends(userId);
  res.status(StatusCodes.OK).json({ success: true, friends });
};

export const getFriendRequests = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const requests = await friendService.getFriendRequests(userId);
  res.status(StatusCodes.OK).json({ success: true, requests });
};

export const sendFriendRequest = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { targetUserId } = req.params;

  try {
    const friendship = await friendService.sendFriendRequest(userId, targetUserId);
    res.status(StatusCodes.OK).json({ success: true, friendship });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    if (
      [
        'CANNOT_BEFRIEND_SELF',
        'ALREADY_FRIENDS',
        'REQUEST_ALREADY_SENT',
        'FRIENDSHIP_BLOCKED',
      ].includes(error.message)
    ) {
      res.status(StatusCodes.BAD_REQUEST).json({ success: false, error: error.message });
      return;
    }
    throw error;
  }
};

export const acceptFriendRequest = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { targetUserId } = req.params;

  try {
    const friendship = await friendService.acceptFriendRequest(userId, targetUserId);
    res.status(StatusCodes.OK).json({ success: true, friendship });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    if (['NO_PENDING_REQUEST', 'CANNOT_ACCEPT_OWN_REQUEST'].includes(error.message)) {
      res.status(StatusCodes.BAD_REQUEST).json({ success: false, error: error.message });
      return;
    }
    throw error;
  }
};

export const removeFriend = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { targetUserId } = req.params;

  await friendService.removeFriend(userId, targetUserId);
  res.status(StatusCodes.OK).json({ success: true, message: 'Friendship removed' });
};

export const getMutualFriends = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { targetUserId } = req.params;

  const mutuals = await friendService.getMutualFriends(userId, targetUserId);
  res.status(StatusCodes.OK).json({ success: true, mutuals });
};

export const getFriendshipStatus = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { targetUserId } = req.params;

  const status = await friendService.getFriendshipStatus(userId, targetUserId);
  res.status(StatusCodes.OK).json({ success: true, status });
};
