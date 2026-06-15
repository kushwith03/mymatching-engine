import { Router } from 'express';
import * as groupController from './group.controller.js';
import { authMiddleware, optionalAuth } from '../../middleware/auth.js';

const router = Router();

// Public / Option-Auth routes
router.get('/', optionalAuth, groupController.listGroups);
router.get('/me', authMiddleware, groupController.listUserGroups);
router.get('/:id', optionalAuth, groupController.getGroupDetails);

// Protected routes
router.post('/', authMiddleware, groupController.createGroup);
router.patch('/:id', authMiddleware, groupController.updateGroup);
router.delete('/:id', authMiddleware, groupController.deleteGroup);

// Membership routes
router.post('/:id/join', authMiddleware, groupController.joinGroup);
router.post('/:id/leave', authMiddleware, groupController.leaveGroup);
router.patch('/:id/members/:userId/role', authMiddleware, groupController.updateMemberRole);
router.delete('/:id/members/:userId', authMiddleware, groupController.kickMember);

// Chat messages routes
router.get('/:id/messages', authMiddleware, groupController.listMessages);
router.post('/:id/messages', authMiddleware, groupController.postMessage);

export default router;
