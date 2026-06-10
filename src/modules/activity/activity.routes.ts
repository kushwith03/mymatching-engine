import { Router } from 'express';
import * as activityController from './activity.controller.js';
import { authMiddleware } from '../../middleware/auth.js';

const router = Router();

// Public routes
router.get('/', activityController.listMarketplace);
router.get('/:id', activityController.getActivity);

// Protected routes
router.post('/', authMiddleware, activityController.createActivity);
router.patch('/:id', authMiddleware, activityController.updateActivity);
router.patch('/:id/status', authMiddleware, activityController.transitionStatus);
router.delete('/:id', authMiddleware, activityController.deleteActivity);

export default router;
