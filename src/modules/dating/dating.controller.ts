import { Response } from 'express';
import { StatusCodes } from 'http-status-codes';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { z } from 'zod';
import { AuthRequest } from '../../middleware/auth.js';
import * as datingProfileService from './datingProfile.service.js';
import * as matchingEngineService from './matchingEngine.service.js';
import * as traditionalDatingService from './traditionalDating.service.js';
import * as datingChatService from './datingChat.service.js';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import * as mysteryChallengeService from './mysteryChallenge.service.js';
import { handleDatingControllerError } from './dating.error.js';
import {
  createDatingProfileSchema,
  updateDatingProfileSchema,
  candidateDiscoverySchema,
  postChatMessageSchema,
  getChatMessagesQuerySchema,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  initiateMysteryChallengeSchema,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  respondMysteryChallengeSchema,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  setMeetingPointSchema,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  mysteryGpsCheckInSchema,
  swipeSchema,
} from './dating.validation.js';

export const getProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  try {
    const profile = await datingProfileService.getProfileByUserId(userId);
    res.status(StatusCodes.OK).json({ success: true, profile });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const createProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  try {
    const validated = createDatingProfileSchema.parse({ ...req.body, user_id: userId });
    const profile = await datingProfileService.createProfile(validated);
    res.status(StatusCodes.CREATED).json({ success: true, profile });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  try {
    const validated = updateDatingProfileSchema.parse(req.body);
    const profile = await datingProfileService.updateProfile(userId, validated);
    res.status(StatusCodes.OK).json({ success: true, profile });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    handleDatingControllerError(res, error, { defaultStatus: StatusCodes.BAD_REQUEST });
  }
};

export const discoverCandidates = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  const { latitude, longitude, limit, offset } = req.query;

  const queryObj = {
    user_id: userId,
    latitude: latitude !== undefined ? parseFloat(latitude as string) : undefined,
    longitude: longitude !== undefined ? parseFloat(longitude as string) : undefined,
    limit: limit !== undefined ? parseInt(limit as string, 10) : 20,
    offset: offset !== undefined ? parseInt(offset as string, 10) : 0,
  };

  try {
    const validated = candidateDiscoverySchema.parse(queryObj);
    const candidates = await matchingEngineService.discoverCandidates(validated);
    res.status(StatusCodes.OK).json({ success: true, candidates });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    handleDatingControllerError(res, error, { notFoundMessage: 'Create a dating profile first' });
  }
};

export const swipe = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  try {
    const validated = swipeSchema.parse(req.body);
    const result = await traditionalDatingService.processSwipeAction(
      userId,
      validated.target_user_id,
      validated.action,
    );
    res.status(StatusCodes.OK).json({ success: true, ...result });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    handleDatingControllerError(res, error, { defaultStatus: StatusCodes.BAD_REQUEST });
  }
};

export const getMatches = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  try {
    const matches = await traditionalDatingService.getMutualMatches(userId);
    res.status(StatusCodes.OK).json({ success: true, matches });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const initChatRoom = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  const matchId = req.params.matchId as string;
  try {
    const roomId = await datingChatService.getOrCreateDatingChatRoom(matchId, userId);
    res.status(StatusCodes.OK).json({ success: true, roomId });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const listChatRooms = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  try {
    const rooms = await datingChatService.listDatingChats(userId);
    res.status(StatusCodes.OK).json({ success: true, rooms });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const getMessages = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  const roomId = req.params.roomId as string;
  try {
    const query = getChatMessagesQuerySchema.parse(req.query);
    const messages = await datingChatService.getDatingMessages(
      roomId,
      userId,
      query.limit,
      query.before,
    );
    res.status(StatusCodes.OK).json({ success: true, messages });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const sendMessage = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  const roomId = req.params.roomId as string;
  try {
    const data = postChatMessageSchema.parse(req.body);
    const message = await datingChatService.postDatingMessage(
      roomId,
      userId,
      data.content,
      data.message_type,
      data.attachment_url,
    );
    res.status(StatusCodes.CREATED).json({ success: true, message });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const markSeen = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  const roomId = req.params.roomId as string;
  try {
    await datingChatService.markRoomAsSeen(roomId, userId);
    res.status(StatusCodes.OK).json({ success: true });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const getUnreadCount = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  try {
    const count = await datingChatService.getUnreadDatingCount(userId);
    res.status(StatusCodes.OK).json({ success: true, unreadCount: count });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};
