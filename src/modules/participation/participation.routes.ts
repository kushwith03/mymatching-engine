import { Router } from 'express';
import * as participationController from './participation.controller.js';
import { authMiddleware } from '../../middleware/auth.js';
import { joinRequestLimiter } from '../../middleware/rate-limit.js';

const router = Router();

// Routes nested under /activities/:id/... (managed via the activity router usually, or here)
// For simplicity, we'll define them here and mount them properly.

export const activityParticipationRoutes = Router({ mergeParams: true });
activityParticipationRoutes.post(
  '/join',
  authMiddleware,
  joinRequestLimiter,
  participationController.joinActivity,
);
activityParticipationRoutes.get(
  '/participants',
  authMiddleware,
  participationController.listParticipants,
);
activityParticipationRoutes.get('/my-status', authMiddleware, participationController.getMyStatus);

// Independent routes for participation management
const managementRouter = Router();
managementRouter.patch(
  '/:id/approve',
  authMiddleware,
  participationController.approveParticipation,
);
managementRouter.patch('/:id/reject', authMiddleware, participationController.rejectParticipation);
managementRouter.patch(
  '/:id/waitlist',
  authMiddleware,
  participationController.waitlistParticipation,
);
managementRouter.patch('/:id/cancel', authMiddleware, participationController.cancelParticipation);
managementRouter.get('/:id/vetting-chat', authMiddleware, participationController.getVettingChat);

export default managementRouter;
