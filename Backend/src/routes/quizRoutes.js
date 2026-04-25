import { Router } from 'express';
import {
  getAllQuizzes,
  getQuizById,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  submitAttempt,
  getAttempts,
  getAttemptById
} from '../controllers/quizController.js';
import { authenticate } from '../middleware/auth.js';
import { requireTeacher } from '../middleware/roleCheck.js';
import { validate, validateParams, schemas } from '../middleware/validation.js';

const router = Router();

router.use(authenticate);

// Quiz routes
router.get('/', getAllQuizzes);
router.get('/attempts', getAttempts);
router.get('/attempts/:id', validateParams(schemas.uuidParam), getAttemptById);
router.get('/:id', validateParams(schemas.uuidParam), getQuizById);
router.post('/', requireTeacher, validate(schemas.createQuiz), createQuiz);
router.put('/:id', requireTeacher, validateParams(schemas.uuidParam), updateQuiz);
router.delete('/:id', requireTeacher, validateParams(schemas.uuidParam), deleteQuiz);
router.post('/:id/attempt', validateParams(schemas.uuidParam), validate(schemas.submitQuizAttempt), submitAttempt);

export default router;
