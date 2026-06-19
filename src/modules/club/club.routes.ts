import { Router } from 'express';
import * as clubController from './club.controller.js';
import { authMiddleware, optionalAuth } from '../../middleware/auth.js';

const router = Router();

router.get('/', optionalAuth, clubController.listClubs);
router.post('/', authMiddleware, clubController.createClub);
router.get('/me', authMiddleware, clubController.getMyClubs);

router.get('/:idOrSlug', clubController.getClub);
router.post('/:id/join', authMiddleware, clubController.joinClub);
router.post('/:id/members/:userId/approve', authMiddleware, clubController.approveMember);
router.get('/:id/members', clubController.listMembers);

router.get('/:id/feed', optionalAuth, clubController.getFeed);
router.post('/:id/feed', authMiddleware, clubController.createPost);

router.get('/:id/activities', clubController.getActivities);

export default router;
