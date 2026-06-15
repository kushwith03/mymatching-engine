import { Router } from 'express';
import * as demoController from './demo.controller.js';
import { authMiddleware } from '../../middleware/auth.js';

const router = Router();

router.post('/generate', authMiddleware, demoController.generateDemoData);
router.post('/remove', authMiddleware, demoController.removeDemoData);

export default router;
