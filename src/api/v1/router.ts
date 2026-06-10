import { Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import authRoutes from '../../modules/auth/auth.routes.js';
import activityRoutes from '../../modules/activity/activity.routes.js';
import participationRoutes, { activityParticipationRoutes } from '../../modules/participation/participation.routes.js';
import trustRoutes from '../../modules/trust/trust.routes.js';
import attendanceRoutes, { activityAttendanceRoutes } from '../../modules/attendance/attendance.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(StatusCodes.OK).json({ status: 'OK', timestamp: new Date().toISOString() });
});

router.use('/auth', authRoutes);
router.use('/activities', activityRoutes);
router.use('/participations', participationRoutes);
router.use('/trust', trustRoutes);
router.use('/attendance', attendanceRoutes);

// Nest participation routes under activities
activityRoutes.use('/:id', activityParticipationRoutes);

// Nest attendance routes under activities
activityRoutes.use('/:id/attendance', activityAttendanceRoutes);

export default router;
