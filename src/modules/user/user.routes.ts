import { Router } from 'express';
import * as userController from './user.controller.js';
import { authMiddleware } from '../../middleware/auth.js';
import { rateLimit } from 'express-rate-limit';

const router = Router();

// Username availability check (Rate limited)
const usernameCheckLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50,
  message: { error: 'Too many username checks. Please try again later.' }
});

router.get('/check-username', authMiddleware, usernameCheckLimiter, userController.checkUsername);
router.patch('/me', authMiddleware, userController.updateMe);

router.post('/report', authMiddleware, userController.reportUser);
router.post('/block', authMiddleware, userController.blockUser);
router.delete('/block/:blocked_user_id', authMiddleware, userController.unblockUser);
router.get('/blocks', authMiddleware, userController.listBlocks);

export default router;
