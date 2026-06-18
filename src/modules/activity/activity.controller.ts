import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import * as activityService from './activity.service.js';
import * as participationService from '../participation/participation.service.js';
import * as activityAnalyticsService from './activity.analytics.service.js';
import { AuthRequest, optionalAuth } from '../../middleware/auth.js';

import {
  createActivitySchema,
  updateActivitySchema,
  transitionStatusSchema,
  toggleUrgencySchema,
} from './activity.validation.js';

export const createActivity = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const validated = createActivitySchema.parse(req.body);
    
    // Map legacy categories to SPORTS for older clients
    if (validated.category === 'INDOOR' || validated.category === 'OUTDOOR') {
      validated.category = 'SPORTS';
    }

    const activity = await activityService.create({
      ...validated,
      host_id: req.user!.id,
    });
    res.status(StatusCodes.CREATED).json({ activity });
  } catch (error) {
    next(error);
  }
};

export const getActivity = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    // First fetch with blurred location to check auth without leaking
    let activity = await activityService.findById(req.params.id as string, true);
    if (!activity) {
      return res.status(StatusCodes.NOT_FOUND).json({ error: 'Activity not found' });
    }

    let isApprovedOrHost = false;
    if (req.user && req.user.id) {
      if (activity.host_id === req.user.id) {
        isApprovedOrHost = true;
      } else {
        const participation = await participationService.findByActivityAndUser(
          activity.id,
          req.user.id,
        );
        if (participation && participation.status === 'APPROVED') {
          isApprovedOrHost = true;
        }
      }
    }

    if (isApprovedOrHost) {
      // Re-fetch with exact location
      const exactActivity = await activityService.findById(req.params.id as string, false);
      if (exactActivity) {
        activity = exactActivity;
      }
    }

    // Enforce host visibility only for PIN
    if (req.user?.id !== activity?.host_id && activity) {
      activity.check_in_pin = null;
    }

    // --- ANALYTICS (Requirement 7) ---
    if (activity.is_urgent) {
      await activityAnalyticsService.trackUrgentEvent(
        activity.id,
        activityAnalyticsService.UrgentEventType.VIEW,
        req.user?.id,
      );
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
      return res
        .status(StatusCodes.FORBIDDEN)
        .json({ error: 'Only the host can update this activity' });
    }

    const validated = updateActivitySchema.parse(req.body);
    
    // Map legacy categories to SPORTS for older clients
    if (validated.category === 'INDOOR' || validated.category === 'OUTDOOR') {
      validated.category = 'SPORTS';
    }

    const updated = await activityService.update(req.params.id as string, validated);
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
      return res
        .status(StatusCodes.FORBIDDEN)
        .json({ error: 'Only the host can change activity status' });
    }

    const { status } = transitionStatusSchema.parse(req.body);
    const updated = await activityService.transitionStatus(req.params.id as string, status);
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
      return res
        .status(StatusCodes.FORBIDDEN)
        .json({ error: 'Only the host can delete this activity' });
    }

    await activityService.softDelete(req.params.id as string);
    res.status(StatusCodes.NO_CONTENT).send();
  } catch (error) {
    next(error);
  }
};

export const toggleUrgency = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { is_urgent } = toggleUrgencySchema.parse(req.body);
    const updated = await activityService.toggleUrgency(
      req.params.id as string,
      req.user!.id,
      is_urgent,
    );
    if (!updated) {
      return res.status(StatusCodes.NOT_FOUND).json({ error: 'Activity not found' });
    }
    res.status(StatusCodes.OK).json({ activity: updated });
  } catch (error) {
    next(error);
  }
};

export const listMarketplace = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const filters = {
      category: req.query.category as string,
      sub_category: req.query.subCategory as string,
      sort_by: req.query.sortBy as string,
      query: req.query.query as string,
      distance_meters: req.query.distance ? parseInt(req.query.distance as string) : undefined,
      latitude: req.query.lat ? parseFloat(req.query.lat as string) : undefined,
      longitude: req.query.lng ? parseFloat(req.query.lng as string) : undefined,
      start_date: req.query.startDate ? new Date(req.query.startDate as string) : undefined,
      end_date: req.query.endDate ? new Date(req.query.endDate as string) : undefined,
      status: req.query.status as any,
      is_urgent:
        req.query.isUrgent === 'true' ? true : req.query.isUrgent === 'false' ? false : undefined,
      starting_soon: req.query.startingSoon === 'true' ? true : undefined,
      beginner_friendly: req.query.beginnerFriendly === 'true' ? true : undefined,
      verified_host: req.query.verifiedHost === 'true' ? true : undefined,
      high_trust: req.query.highTrust === 'true' ? true : undefined,
      new_activities: req.query.newActivities === 'true' ? true : undefined,
      cursor: req.query.cursor as string,
      limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
      current_user_id: req.user?.id,
      group_id: req.query.groupId as string,
    };

    const result = await activityService.listMarketplace(filters);
    res.status(StatusCodes.OK).json(result);
  } catch (error) {
    next(error);
  }
};
