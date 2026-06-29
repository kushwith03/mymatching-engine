import { Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { AuthRequest } from '../../middleware/auth.js';
import * as userService from './user.service.js';
import * as scheduleService from './user.schedule.service.js';
import { logSecurityEvent, SecurityEvent } from '../../utils/security.logger.js';
import { enrichUserProfile } from '../auth/auth.utils.js';

import { updateMeSchema, createReportSchema, createBlockSchema, updateUniversalProfileSchema, updateIntentsSchema } from './user.validation.js';

export const getScheduleCounts = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const counts = await scheduleService.getMyScheduleCounts(req.user!.id);
    res.status(StatusCodes.OK).json({ counts });
  } catch (error) {
    next(error);
  }
};

export const getHostingSchedule = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
    const cursor = req.query.cursor as string;
    const result = await scheduleService.getMyHosting(req.user!.id, limit, cursor);
    res.status(StatusCodes.OK).json(result);
  } catch (error) {
    next(error);
  }
};

export const getUpcomingSchedule = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
    const cursor = req.query.cursor as string;
    const result = await scheduleService.getMyUpcoming(req.user!.id, limit, cursor);
    res.status(StatusCodes.OK).json(result);
  } catch (error) {
    next(error);
  }
};

export const getPendingSchedule = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
    const cursor = req.query.cursor as string;
    const result = await scheduleService.getMyPending(req.user!.id, limit, cursor);
    res.status(StatusCodes.OK).json(result);
  } catch (error) {
    next(error);
  }
};

export const getPastSchedule = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
    const cursor = req.query.cursor as string;
    const result = await scheduleService.getMyPast(req.user!.id, limit, cursor);
    res.status(StatusCodes.OK).json(result);
  } catch (error) {
    next(error);
  }
};

export const checkUsername = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { username } = req.query;
    if (!username || typeof username !== 'string') {
      return res.status(StatusCodes.BAD_REQUEST).json({ error: 'Username is required' });
    }

    const available = await userService.isUsernameAvailable(username);
    res.status(StatusCodes.OK).json({ available });
  } catch (error) {
    next(error);
  }
};

export const searchUsers = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { q } = req.query;
    if (!q || typeof q !== 'string' || q.length < 2) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ error: 'Search query must be at least 2 characters long' });
    }

    const users = await userService.searchUsers(req.user!.id, q, 50);
    res.status(StatusCodes.OK).json({ users });
  } catch (error) {
    next(error);
  }
};

export const updateMe = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const validated = updateMeSchema.parse(req.body);
    const { display_name, username, interests, bio, gender, city, profile_photo_url, languages } = validated;

    const user = await userService.findById(userId);
    if (!user) {
      return res.status(StatusCodes.NOT_FOUND).json({ error: 'User not found' });
    }

    const updates: any = {};

    if (display_name !== undefined) updates.display_name = display_name;
    if (bio !== undefined) updates.bio = bio;
    if (gender !== undefined) updates.gender = gender;
    if (city !== undefined) updates.city = city;
    if (profile_photo_url !== undefined) updates.profile_photo_url = profile_photo_url;
    if (languages !== undefined) updates.languages = languages;

    if (interests !== undefined) {
      updates.interests = JSON.stringify(interests);
    }

    if (username !== undefined) {
      const normalizedUsername = username.toLowerCase();

      // Uniqueness (if changed)
      if (user.username !== normalizedUsername) {
        const available = await userService.isUsernameAvailable(normalizedUsername);
        if (!available) {
          return res.status(StatusCodes.CONFLICT).json({ error: 'Username is already taken' });
        }

        // Cooldown (14 days)
        if (user.username_changed_at) {
          const lastChanged = new Date(user.username_changed_at);
          const now = new Date();
          const diffDays = (now.getTime() - lastChanged.getTime()) / (1000 * 60 * 60 * 24);

          if (diffDays < 14) {
            const remainingDays = Math.ceil(14 - diffDays);
            return res.status(StatusCodes.FORBIDDEN).json({
              error: `Username can only be changed once every 14 days. You can change it again in ${remainingDays} days.`,
            });
          }
        }

        updates.username = normalizedUsername;
        updates.username_changed_at = new Date();

        logSecurityEvent({
          event: SecurityEvent.USERNAME_CHANGED,
          userId,
          metadata: { old_username: user.username, new_username: normalizedUsername },
        });
      }
    }

    if (Object.keys(updates).length === 0) {
      const enriched = await enrichUserProfile(user);
      return res.status(StatusCodes.OK).json({ user: enriched });
    }

    const updatedUser = await userService.update(userId, updates);
    const enriched = await enrichUserProfile(updatedUser);
    res.status(StatusCodes.OK).json({ user: enriched });
  } catch (error) {
    next(error);
  }
};

export const reportUser = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const validated = createReportSchema.parse(req.body);
    const report = await userService.reportUser(req.user!.id, validated);
    res.status(StatusCodes.CREATED).json({ success: true, report });
  } catch (error) {
    next(error);
  }
};

export const blockUser = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { blocked_user_id } = createBlockSchema.parse(req.body);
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

export const updateUniversalProfile = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const validated = updateUniversalProfileSchema.parse(req.body);
    const updatedUser = await userService.updateUniversalProfile(userId, validated);
    if (!updatedUser) {
      return res.status(StatusCodes.NOT_FOUND).json({ error: 'User not found' });
    }
    const enriched = await enrichUserProfile(updatedUser);
    res.status(StatusCodes.OK).json({ user: enriched });
  } catch (error) {
    next(error);
  }
};

export const updateIntents = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const validated = updateIntentsSchema.parse(req.body);
    const updatedUser = await userService.toggleIntents(userId, validated);
    if (!updatedUser) {
      return res.status(StatusCodes.NOT_FOUND).json({ error: 'User not found' });
    }
    const enriched = await enrichUserProfile(updatedUser);
    res.status(StatusCodes.OK).json({ user: enriched });
  } catch (error) {
    next(error);
  }
};
