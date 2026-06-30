import { Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { z } from 'zod';
import { AuthRequest } from '../../middleware/auth.js';
import * as datingProfileService from './datingProfile.service.js';
import * as matchingEngineService from './matchingEngine.service.js';
import * as traditionalDatingService from './traditionalDating.service.js';
import * as datingChatService from './datingChat.service.js';
import * as mysteryChallengeService from './mysteryChallenge.service.js';
import { handleDatingControllerError } from './dating.error.js';
import {
  createDatingProfileSchema,
  updateDatingProfileSchema,
  candidateDiscoverySchema,
  postChatMessageSchema,
  getChatMessagesQuerySchema,
  initiateMysteryChallengeSchema,
  respondMysteryChallengeSchema,
  setMeetingPointSchema,
  mysteryGpsCheckInSchema,
} from './dating.validation.js';

export const getProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  try {
    const profile = await datingProfileService.getProfileByUserId(userId);
    res.status(StatusCodes.OK).json({ success: true, profile });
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
  } catch (error: any) {
    handleDatingControllerError(res, error, { notFoundMessage: 'Create a dating profile first' });
  }
};

const swipeSchema = z.object({
  target_user_id: z.string().uuid(),
  action: z.enum(['LIKE', 'PASS', 'SUPER_LIKE']),
});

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
  } catch (error: any) {
    handleDatingControllerError(res, error, { defaultStatus: StatusCodes.BAD_REQUEST });
  }
};

export const getMatches = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  try {
    const matches = await traditionalDatingService.getMutualMatches(userId);
    res.status(StatusCodes.OK).json({ success: true, matches });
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
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const listChatRooms = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  try {
    const rooms = await datingChatService.listDatingChats(userId);
    res.status(StatusCodes.OK).json({ success: true, rooms });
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
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const getUnreadCount = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  try {
    const count = await datingChatService.getUnreadDatingCount(userId);
    res.status(StatusCodes.OK).json({ success: true, unreadCount: count });
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const initiateMysteryChallenge = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  try {
    const validatedData = initiateMysteryChallengeSchema.parse(req.body);
    const challenge = await mysteryChallengeService.initiateMysteryChallenge(userId, validatedData);
    res.status(StatusCodes.CREATED).json({ success: true, challenge });
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const respondToMysteryChallenge = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  const challengeId = req.params.challengeId as string;
  try {
    const { action } = respondMysteryChallengeSchema.parse(req.body);
    const challenge = await mysteryChallengeService.respondToMysteryChallenge(
      userId,
      challengeId,
      action,
    );
    res.status(StatusCodes.OK).json({ success: true, challenge });
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const getMysteryInvitations = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  try {
    const invitations = await mysteryChallengeService.listMysteryInvitations(userId);
    res.status(StatusCodes.OK).json({ success: true, invitations });
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const getMysteryHistory = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  try {
    const history = await mysteryChallengeService.listMysteryHistory(userId);
    res.status(StatusCodes.OK).json({ success: true, history });
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const confirmMysteryVenue = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  const challengeId = req.params.challengeId as string;
  try {
    const challenge = await mysteryChallengeService.confirmVenue(userId, challengeId);
    res.status(StatusCodes.OK).json({ success: true, challenge });
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const getPartnerPhotoReveal = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  const challengeId = req.params.challengeId as string;
  try {
    const revealData = await mysteryChallengeService.getPartnerPhotoReveal(userId, challengeId);
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.status(StatusCodes.OK).json({ success: true, ...revealData });
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const simulateGpsCheckIn = async (req: AuthRequest, res: Response): Promise<void> => {
  if (process.env.NODE_ENV === 'production') {
    res.status(StatusCodes.FORBIDDEN).json({ success: false, error: 'Simulated check-in is disabled in production' });
    return;
  }
  const userId = req.user!.id;
  const challengeId = req.params.challengeId as string;
  try {
    const challenge = await mysteryChallengeService.simulateGpsCheckIn(userId, challengeId);
    res.status(StatusCodes.OK).json({ success: true, challenge });
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const setMysteryMeetingPoint = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  const challengeId = req.params.challengeId as string;
  try {
    const validated = setMeetingPointSchema.parse(req.body);
    const challenge = await mysteryChallengeService.setMeetingPoint(userId, challengeId, validated);
    res.status(StatusCodes.OK).json({ success: true, challenge });
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const performMysteryGpsCheckIn = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  const challengeId = req.params.challengeId as string;
  try {
    const { latitude, longitude } = mysteryGpsCheckInSchema.parse(req.body);
    const result = await mysteryChallengeService.performGpsCheckIn(
      userId,
      challengeId,
      latitude,
      longitude,
    );
    res.status(StatusCodes.OK).json({ success: true, ...result });
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const completeMysteryChallenge = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  const challengeId = req.params.challengeId as string;
  try {
    const challenge = await mysteryChallengeService.completeChallenge(userId, challengeId);
    res.status(StatusCodes.OK).json({ success: true, challenge });
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};
