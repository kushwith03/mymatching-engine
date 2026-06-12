import { Router } from 'express';
import * as legalController from './legal.controller.js';
import { authMiddleware, optionalAuth } from '../../middleware/auth.js';

const router = Router();

// Publicly accessible policies
router.get('/active', optionalAuth, legalController.getActivePolicies);

// User-specific agreement tracking
router.get('/me/agreements', authMiddleware, legalController.getUserAgreements);
router.post('/me/agreements', authMiddleware, legalController.recordAgreements);
router.get('/me/missing-agreements', authMiddleware, legalController.getMissingAgreements);

export default router;
