import { Router } from 'express';
import {
  getDashboardAnalytics,
  getPerformanceData,
  getSubjectAnalytics,
  getStudyTimeData,
  trackStudySession,
  exportReport
} from '../controllers/analyticsController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/dashboard', getDashboardAnalytics);
router.get('/performance', getPerformanceData);
router.get('/subjects', getSubjectAnalytics);
router.get('/study-time', getStudyTimeData);
router.post('/track', trackStudySession);
router.get('/export', exportReport);

export default router;
