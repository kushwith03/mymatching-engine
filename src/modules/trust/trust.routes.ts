import { Router } from 'express';
import * as trustController from './trust.controller.js';
import { authMiddleware } from '../../middleware/auth.js';

const router = Router();

router.get('/me', authMiddleware, trustController.getMyTrustProfile);
router.get('/me/history', authMiddleware, trustController.getMyTrustHistory);
router.get('/me/restrictions', authMiddleware, trustController.getMyRestrictions);
router.get('/me/outcomes', authMiddleware, trustController.getMyOutcomes);
router.get('/:userId', authMiddleware, trustController.getUserTrustProfile);

export default router;
