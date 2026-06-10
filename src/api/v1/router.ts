import { Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import authRoutes from '../../modules/auth/auth.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(StatusCodes.OK).json({ status: 'OK', timestamp: new Date().toISOString() });
});

router.use('/auth', authRoutes);

export default router;
