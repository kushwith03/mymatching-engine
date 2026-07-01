import { Router } from 'express';
import * as attendanceController from './attendance.controller.js';
import { authMiddleware } from '../../middleware/auth.js';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const router = Router();

// Nested under /activities/:id/attendance
export const activityAttendanceRoutes = Router({ mergeParams: true });
activityAttendanceRoutes.post('/check-in', authMiddleware, attendanceController.checkIn);

// We need to import the pin check-in rate limiter
import { pinCheckInLimiter } from '../../middleware/rate-limit.js';
activityAttendanceRoutes.post(
  '/check-in/pin',
  authMiddleware,
  pinCheckInLimiter,
  attendanceController.checkInPIN,
);

activityAttendanceRoutes.get('/my-status', authMiddleware, attendanceController.getMyStatus);
activityAttendanceRoutes.get('/', authMiddleware, attendanceController.listActivityAttendance);

// Independent management route
const managementRouter = Router();
managementRouter.post('/:id/host-confirm', authMiddleware, attendanceController.hostConfirm);

export default managementRouter;
