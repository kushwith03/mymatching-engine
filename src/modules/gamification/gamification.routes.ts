import { Router } from 'express';
import { authMiddleware } from '../../middleware/auth.js';
import { getMyGamificationProfile, getUserGamificationProfile } from './gamification.controller.js';

const router = Router();

router.use(authMiddleware);

router.get('/me', getMyGamificationProfile);
router.get('/user/:userId', getUserGamificationProfile);

export default router;
