import { Router } from 'express';
import * as messageController from './message.controller.js';
import { authMiddleware } from '../../middleware/auth.js';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const router = Router();

// Nested under /activities/:id/messages
export const activityMessageRoutes = Router({ mergeParams: true });
activityMessageRoutes.get('/', authMiddleware, messageController.listMessages);
activityMessageRoutes.post('/', authMiddleware, messageController.postMessage);

// Independent management routes
const managementRouter = Router();
managementRouter.patch('/:msgId', authMiddleware, messageController.editMessage);
managementRouter.delete('/:msgId', authMiddleware, messageController.deleteMessage);
managementRouter.patch('/:msgId/pin', authMiddleware, messageController.togglePin);

export default managementRouter;
