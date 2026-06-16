import { Router } from 'express';
import * as trustController from './trust.controller.js';
import { authMiddleware } from '../../middleware/auth.js';

const router = Router();

router.get('/me', authMiddleware, trustController.getMyTrustProfile);
router.get('/me/history', authMiddleware, trustController.getMyTrustHistory);
router.get('/me/restrictions', authMiddleware, trustController.getMyRestrictions);
router.get('/me/outcomes', authMiddleware, trustController.getMyOutcomes);
router.get('/username/:username', authMiddleware, trustController.getUserTrustProfileByUsername);
router.get('/:userId', authMiddleware, trustController.getUserTrustProfile);
router.get('/:userId/outcomes', authMiddleware, trustController.getUserOutcomes);
router.get('/:userId/restrictions', authMiddleware, trustController.getUserRestrictions);
router.get('/:userId/history', authMiddleware, trustController.getUserTrustHistory);

export default router;
