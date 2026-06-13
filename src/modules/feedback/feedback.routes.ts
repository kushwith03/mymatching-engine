import { Router } from 'express';
import * as feedbackController from './feedback.controller.js';
import { authMiddleware } from '../../middleware/auth.js';
import { feedbackLimiter } from '../../middleware/rate-limit.js';

const router = Router();

router.post('/', authMiddleware, feedbackLimiter, feedbackController.submitFeedback);

export default router;
