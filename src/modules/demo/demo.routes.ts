import { Router } from 'express';
import * as demoController from './demo.controller.js';
import { authMiddleware } from '../../middleware/auth.js';

const router = Router();

router.post('/generate', authMiddleware, demoController.generateDemoData);
router.post('/remove', authMiddleware, demoController.removeDemoData);
router.delete('/delete-account', authMiddleware, demoController.deleteAccount);
router.post('/reset-db', authMiddleware, demoController.resetDb);

export default router;
