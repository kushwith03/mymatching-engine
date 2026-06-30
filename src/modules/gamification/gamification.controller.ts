import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth.js';
import { GamificationService } from './gamification.service.js';

const gamificationService = new GamificationService();

export const getMyGamificationProfile = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const data = await gamificationService.getProfileAndBadges(userId);
    res.json(data);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch gamification profile' });
  }
};

export const getUserGamificationProfile = async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;
    const data = await gamificationService.getProfileAndBadges(userId);
    res.json(data);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch gamification profile' });
  }
};
