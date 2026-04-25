import { Router } from 'express';
import {
  getMockTests,
  getMockTestById,
  startMockTest,
  submitMockTest,
  getResults
} from '../controllers/mockTestController.js';
import { authenticate } from '../middleware/auth.js';
import { validateParams, schemas } from '../middleware/validation.js';

const router = Router();

router.use(authenticate);

router.get('/', getMockTests);
router.get('/results', getResults);
router.get('/:id', validateParams(schemas.uuidParam), getMockTestById);
router.post('/:id/start', validateParams(schemas.uuidParam), startMockTest);
router.post('/:id/submit', validateParams(schemas.uuidParam), submitMockTest);

export default router;
