import { Router } from 'express';
import { demandController } from './demand.controller.js';
import { optionalAuth } from '../../middleware/auth.js';

import { authMiddleware } from '../../middleware/auth.js';

const router = Router();

// POST /v1/marketplace/demand
router.post('/demand', optionalAuth, demandController.registerDemand);

// GET /v1/marketplace/demand-signals (Admin only)
router.get('/demand-signals', authMiddleware, demandController.getDemandSignals);

export default router;
