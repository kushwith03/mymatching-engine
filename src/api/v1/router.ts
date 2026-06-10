import { Router } from 'express';
import { StatusCodes } from 'http-status-codes';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(StatusCodes.OK).json({ status: 'OK', timestamp: new Date().toISOString() });
});

export default router;
