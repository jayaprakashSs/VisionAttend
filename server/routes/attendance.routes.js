import { Router } from 'express';
import {
    recordAttendance, getAttendance, getTodayAttendance,
    overrideAttendance, getMyAttendance, startSession, endSession,
    getAnalytics,
} from '../controllers/attendance.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';

const router = Router();

router.use(protect);

// Analytics
router.get('/analytics', authorize('admin', 'super_admin', 'teacher'), getAnalytics);

// Today
router.get('/today', authorize('admin', 'super_admin', 'teacher'), getTodayAttendance);

// My attendance (student)
router.get('/my', getMyAttendance);

// Sessions
router.post('/session/start', authorize('admin', 'super_admin', 'teacher'), startSession);
router.post('/session/end', authorize('admin', 'super_admin', 'teacher'), endSession);

// Recognition callback (from Python service)
router.post('/recognize', authorize('admin', 'super_admin', 'teacher'), recordAttendance);

// Override
router.put('/:id/override', authorize('admin', 'super_admin'), overrideAttendance);

// General attendance list
router.get('/', getAttendance);

export default router;
