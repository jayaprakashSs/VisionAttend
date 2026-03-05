import { Router } from 'express';
import { getReportAnalytics, exportReport, getAuditLogs } from '../controllers/report.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';

const router = Router();

router.use(protect);

router.get('/analytics', authorize('admin', 'super_admin'), getReportAnalytics);
router.get('/export', authorize('admin', 'super_admin', 'teacher'), exportReport);
router.get('/audit', authorize('admin', 'super_admin'), getAuditLogs);

export default router;
