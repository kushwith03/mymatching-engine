import { Router } from 'express';
import * as attendanceController from './attendance.controller.js';
import { authMiddleware } from '../../middleware/auth.js';

const router = Router();

// Nested under /activities/:id/attendance
export const activityAttendanceRoutes = Router({ mergeParams: true });
activityAttendanceRoutes.post('/check-in', authMiddleware, attendanceController.checkIn);
activityAttendanceRoutes.get('/my-status', authMiddleware, attendanceController.getMyStatus);
activityAttendanceRoutes.get('/', authMiddleware, attendanceController.listActivityAttendance);

// Independent management route
const managementRouter = Router();
managementRouter.post('/:id/host-confirm', authMiddleware, attendanceController.hostConfirm);

export default managementRouter;
