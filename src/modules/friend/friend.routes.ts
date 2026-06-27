import { Router } from 'express';
import { authMiddleware } from '../../middleware/auth.js';
import * as friendController from './friend.controller.js';

const router = Router();

// All friend routes require authentication
router.use(authMiddleware);

router.get('/', friendController.getFriends);
router.get('/requests', friendController.getFriendRequests); // pending requests

// User-specific friend actions
router.get('/:targetUserId/mutual', friendController.getMutualFriends);
router.get('/:targetUserId/status', friendController.getFriendshipStatus);
router.post('/:targetUserId/request', friendController.sendFriendRequest);
router.post('/:requesterUserId/accept', friendController.acceptFriendRequest);
router.delete('/:friendUserId', friendController.removeFriend);

export default router;
