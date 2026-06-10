import { Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import authRoutes from '../../modules/auth/auth.routes.js';
import activityRoutes from '../../modules/activity/activity.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(StatusCodes.OK).json({ status: 'OK', timestamp: new Date().toISOString() });
});

router.use('/auth', authRoutes);
router.use('/activities', activityRoutes);

export default router;
