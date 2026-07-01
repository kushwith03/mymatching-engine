import { Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { AuthRequest } from '../../middleware/auth.js';
import * as mysteryChallengeService from './mysteryChallenge.service.js';
import { handleDatingControllerError } from './dating.error.js';
import {
  initiateMysteryChallengeSchema,
  respondMysteryChallengeSchema,
  setMeetingPointSchema,
  mysteryGpsCheckInSchema,
} from './dating.validation.js';

export const initiateMysteryChallenge = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  try {
    const validatedData = initiateMysteryChallengeSchema.parse(req.body);
    const challenge = await mysteryChallengeService.initiateMysteryChallenge(userId, validatedData);
    res.status(StatusCodes.CREATED).json({ success: true, challenge });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const getMysteryInvitations = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  try {
    const invitations = await mysteryChallengeService.listMysteryInvitations(userId);
    res.status(StatusCodes.OK).json({ success: true, invitations });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const getMysteryHistory = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  try {
    const history = await mysteryChallengeService.listMysteryHistory(userId);
    res.status(StatusCodes.OK).json({ success: true, history });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};

export const simulateGpsCheckIn = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  const challengeId = req.params.challengeId as string;
  try {
    const challenge = await mysteryChallengeService.simulateGpsCheckIn(userId, challengeId);
    res.status(StatusCodes.OK).json({ success: true, challenge });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    handleDatingControllerError(res, error);
  }
};
