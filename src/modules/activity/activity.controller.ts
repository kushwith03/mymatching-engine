import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import * as activityService from './activity.service.js';
import { AuthRequest } from '../../middleware/auth.js';

export const createActivity = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const activity = await activityService.create({
      ...req.body,
      host_id: req.user!.id,
    });
    res.status(StatusCodes.CREATED).json({ activity });
  } catch (error) {
    next(error);
  }
};

export const getActivity = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const activity = await activityService.findById(req.params.id as string);
    if (!activity) {
      return res.status(StatusCodes.NOT_FOUND).json({ error: 'Activity not found' });
    }
    res.status(StatusCodes.OK).json({ activity });
  } catch (error) {
    next(error);
  }
};

export const updateActivity = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const activity = await activityService.findById(req.params.id as string);
    if (!activity) {
      return res.status(StatusCodes.NOT_FOUND).json({ error: 'Activity not found' });
    }

    if (activity.host_id !== req.user!.id) {
      return res.status(StatusCodes.FORBIDDEN).json({ error: 'Only the host can update this activity' });
    }

    const updated = await activityService.update(req.params.id as string, req.body);
    res.status(StatusCodes.OK).json({ activity: updated });
  } catch (error) {
    next(error);
  }
};

export const transitionStatus = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const activity = await activityService.findById(req.params.id as string);
    if (!activity) {
      return res.status(StatusCodes.NOT_FOUND).json({ error: 'Activity not found' });
    }

    if (activity.host_id !== req.user!.id) {
      return res.status(StatusCodes.FORBIDDEN).json({ error: 'Only the host can change activity status' });
    }

    const updated = await activityService.transitionStatus(req.params.id as string, req.body.status);
    res.status(StatusCodes.OK).json({ activity: updated });
  } catch (error) {
    next(error);
  }
};

export const deleteActivity = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const activity = await activityService.findById(req.params.id as string);
    if (!activity) {
      return res.status(StatusCodes.NOT_FOUND).json({ error: 'Activity not found' });
    }

    if (activity.host_id !== req.user!.id) {
      return res.status(StatusCodes.FORBIDDEN).json({ error: 'Only the host can delete this activity' });
    }

    await activityService.softDelete(req.params.id as string);
    res.status(StatusCodes.NO_CONTENT).send();
  } catch (error) {
    next(error);
  }
};

export const listMarketplace = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filters = {
      category: req.query.category as string,
      distance_meters: req.query.distance ? parseInt(req.query.distance as string) : undefined,
      latitude: req.query.lat ? parseFloat(req.query.lat as string) : undefined,
      longitude: req.query.lng ? parseFloat(req.query.lng as string) : undefined,
      start_date: req.query.startDate ? new Date(req.query.startDate as string) : undefined,
      end_date: req.query.endDate ? new Date(req.query.endDate as string) : undefined,
      status: req.query.status as any,
      cursor: req.query.cursor as string,
      limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
    };

    const result = await activityService.listMarketplace(filters);
    res.status(StatusCodes.OK).json(result);
  } catch (error) {
    next(error);
  }
};
