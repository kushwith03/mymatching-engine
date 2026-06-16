import { Router } from 'express';
import * as activityController from './activity.controller.js';
import { authMiddleware, optionalAuth } from '../../middleware/auth.js';
import { activityCreationLimiter } from '../../middleware/rate-limit.js';

const router = Router();

// Public / optional auth routes
router.get('/', optionalAuth, activityController.listMarketplace);
router.get('/:id', optionalAuth, activityController.getActivity);

// Protected routes
router.post('/', authMiddleware, activityCreationLimiter, activityController.createActivity);
router.patch('/:id', authMiddleware, activityController.updateActivity);
router.patch('/:id/status', authMiddleware, activityController.transitionStatus);
router.patch('/:id/urgency', authMiddleware, activityController.toggleUrgency);
router.delete('/:id', authMiddleware, activityController.deleteActivity);

import * as recapController from './recap.controller.js';
router.post('/:id/recap', authMiddleware, recapController.createRecap);
router.get('/:id/recap', optionalAuth, recapController.getRecap);
router.post('/recap/:recapId/react', authMiddleware, recapController.toggleReaction);

export default router;
