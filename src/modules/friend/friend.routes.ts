import { Router } from 'express';
import { authMiddleware } from '../../middleware/auth.js';
import * as friendController from './friend.controller.js';

const router = Router();

// All friend routes require authentication
router.use(authMiddleware);

router.get('/', friendController.getFriends);
router.get('/requests', friendController.getFriendRequests);
router.get('/mutual/:targetUserId', friendController.getMutualFriends);
router.get('/status/:targetUserId', friendController.getFriendshipStatus);

router.post('/request/:targetUserId', friendController.sendFriendRequest);
router.post('/accept/:requesterUserId', friendController.acceptFriendRequest);
router.delete('/:friendUserId', friendController.removeFriend);

export default router;
