import { Router } from 'express';
import * as notificationController from './notification.controller.js';
import { authMiddleware } from '../../middleware/auth.js';

const router = Router();

router.get('/', authMiddleware, notificationController.listMyNotifications);
router.get('/unread-count', authMiddleware, notificationController.getUnreadCount);
router.patch('/:id/read', authMiddleware, notificationController.markRead);
router.post('/read-all', authMiddleware, notificationController.markAllRead);
router.patch('/seen', authMiddleware, notificationController.markAllSeen);

export default router;
