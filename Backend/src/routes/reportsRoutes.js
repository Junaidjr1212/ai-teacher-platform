import { Router } from 'express';
import {
  getReports,
  generateReport,
  downloadReport
} from '../controllers/reportsController.js';
import { authenticate } from '../middleware/auth.js';
import { validateParams, schemas } from '../middleware/validation.js';

const router = Router();

router.use(authenticate);

router.get('/', getReports);
router.post('/generate', generateReport);
router.get('/:id/download', validateParams(schemas.uuidParam), downloadReport);

export default router;
