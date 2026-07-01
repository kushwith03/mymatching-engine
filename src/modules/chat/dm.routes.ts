import { Router } from 'express';
import * as dmController from './dm.controller.js';
import { authMiddleware } from '../../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

router.get('/', dmController.listDms);
router.get('/inbox', dmController.getUnifiedInbox);
router.post('/initiate', dmController.getOrCreateDm);
router.get('/:roomId/messages', dmController.getDmMessages);
router.post('/:roomId/messages', dmController.postDmMessage);
router.put('/:roomId/messages/:messageId', dmController.editDmMessage);
router.delete('/:roomId/messages/:messageId', dmController.deleteDmMessage);

export default router;
