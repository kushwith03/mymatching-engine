import { Router } from 'express';
import * as userController from './user.controller.js';
import { authMiddleware } from '../../middleware/auth.js';

const router = Router();

router.post('/report', authMiddleware, userController.reportUser);
router.post('/block', authMiddleware, userController.blockUser);
router.delete('/block/:blocked_user_id', authMiddleware, userController.unblockUser);
router.get('/blocks', authMiddleware, userController.listBlocks);

export default router;
