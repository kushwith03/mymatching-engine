import { Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import * as participationService from './participation.service.js';
import * as activityService from '../activity/activity.service.js';
import { AuthRequest } from '../../middleware/auth.js';

import { joinActivitySchema } from './participation.validation.js';

export const joinActivity = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { message } = joinActivitySchema.parse(req.body);
    const participation = await participationService.createJoinRequest({
      activity_id: req.params.id as string,
      user_id: req.user!.id,
      message,
    });
    res.status(StatusCodes.CREATED).json({ participation });
  } catch (error) {
    next(error);
  }
};

export const listParticipants = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const activity = await activityService.findById(req.params.id as string, true);
    if (!activity) {
      return res.status(StatusCodes.NOT_FOUND).json({ error: 'Activity not found' });
    }

    const participants = await participationService.listByActivity(req.params.id as string);

    // Only the host is allowed to see the private join messages
    if (activity.host_id !== req.user!.id) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      participants.forEach((p: any) => {
        p.message = null;
      });
    }

    res.status(StatusCodes.OK).json({ participants });
  } catch (error) {
    next(error);
  }
};

export const getMyStatus = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const participation = await participationService.findByActivityAndUser(
      req.params.id as string,
      req.user!.id,
    );
    res.status(StatusCodes.OK).json({ participation });
  } catch (error) {
    next(error);
  }
};

export const approveParticipation = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const participation = await participationService.transitionStatus(
      req.params.id as string,
      'APPROVED',
      req.user!.id,
    );
    res.status(StatusCodes.OK).json({ participation });
  } catch (error) {
    next(error);
  }
};

export const rejectParticipation = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const participation = await participationService.transitionStatus(
      req.params.id as string,
      'REJECTED',
      req.user!.id,
    );
    res.status(StatusCodes.OK).json({ participation });
  } catch (error) {
    next(error);
  }
};

export const waitlistParticipation = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const participation = await participationService.transitionStatus(
      req.params.id as string,
      'WAITLISTED',
      req.user!.id,
    );
    res.status(StatusCodes.OK).json({ participation });
  } catch (error) {
    next(error);
  }
};

export const cancelParticipation = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const participation = await participationService.transitionStatus(
      req.params.id as string,
      'CANCELLED',
      req.user!.id,
    );
    res.status(StatusCodes.OK).json({ participation });
  } catch (error) {
    next(error);
  }
};

export const getVettingChat = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const participationId = req.params.id as string;
    const db = (await import('../../database/knex.js')).default;

    // Find the Vetting room for this participation
    const room = await db('chat_rooms')
      .where({ type: 'VETTING', reference_id: participationId })
      .first();
    if (!room) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ error: 'Vetting chat not found or has expired' });
    }

    // Verify membership
    const member = await db('chat_members')
      .where({ room_id: room.id, user_id: req.user!.id })
      .first();
    if (!member) {
      return res
        .status(StatusCodes.FORBIDDEN)
        .json({ error: 'You are not a member of this vetting chat' });
    }

    res.status(StatusCodes.OK).json({ room_id: room.id });
  } catch (error) {
    next(error);
  }
};
