import { Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import authRoutes from '../../modules/auth/auth.routes.js';
import legalRoutes from '../../modules/legal/legal.routes.js';
import activityRoutes from '../../modules/activity/activity.routes.js';
import participationRoutes, {
  activityParticipationRoutes,
} from '../../modules/participation/participation.routes.js';
import trustRoutes from '../../modules/trust/trust.routes.js';
import attendanceRoutes, {
  activityAttendanceRoutes,
} from '../../modules/attendance/attendance.routes.js';
import {
  userRouter as reviewUserRouter,
  reviewRouter as reviewManagementRouter,
  activityReviewRoutes,
} from '../../modules/review/review.routes.js';
import feedbackRoutes from '../../modules/feedback/feedback.routes.js';
import userRoutes from '../../modules/user/user.routes.js';
import notificationRoutes from '../../modules/notification/notification.routes.js';
import messageManagementRouter, {
  activityMessageRoutes,
} from '../../modules/activity/message.routes.js';
import groupRoutes from '../../modules/group/group.routes.js';
import friendRoutes from '../../modules/friend/friend.routes.js';
import gamificationRoutes from '../../modules/gamification/gamification.routes.js';
import dmRoutes from '../../modules/chat/dm.routes.js';
import demoRoutes from '../../modules/demo/demo.routes.js';
import marketplaceRoutes from '../../modules/marketplace/marketplace.routes.js';

import * as healthService from '../../utils/health.service.js';

const router = Router();

router.get('/health', async (_req, res) => {
  const health = await healthService.getHealth();
  const statusCode = health.status === 'OK' ? StatusCodes.OK : StatusCodes.SERVICE_UNAVAILABLE;
  res.status(statusCode).json(health);
});

router.use('/auth', authRoutes);
router.use('/legal', legalRoutes);
router.use('/feedback', feedbackRoutes);
router.use('/marketplace', marketplaceRoutes);
router.use('/activities', activityRoutes);
router.use('/participations', participationRoutes);
router.use('/trust', trustRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/users', reviewUserRouter);
router.use('/users', userRoutes);
router.use('/reviews', reviewManagementRouter);
router.use('/notifications', notificationRoutes);
router.use('/messages', messageManagementRouter);
import clubRoutes from '../../modules/club/club.routes.js';
import datingRoutes from '../../modules/dating/dating.routes.js';

router.use('/groups', groupRoutes);
router.use('/clubs', clubRoutes);
router.use('/friends', friendRoutes);
router.use('/gamification', gamificationRoutes);
router.use('/dms', dmRoutes);
router.use('/demo', demoRoutes);
router.use('/dating', datingRoutes);

// Nest participation routes under activities
activityRoutes.use('/:id', activityParticipationRoutes);

// Nest messages under activities
activityRoutes.use('/:id/messages', activityMessageRoutes);

// Nest attendance routes under activities
activityRoutes.use('/:id/attendance', activityAttendanceRoutes);

// Nest review routes under activities
activityRoutes.use('/:id/reviews', activityReviewRoutes);

export default router;
