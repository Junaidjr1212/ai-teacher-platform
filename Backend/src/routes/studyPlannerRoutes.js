import { Router } from 'express';
import {
  getStudyPlans,
  createStudyPlan,
  updateStudyPlan,
  deleteStudyPlan,
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  getHabits,
  createHabit,
  updateHabit,
  deleteHabit
} from '../controllers/studyPlannerController.js';
import { authenticate } from '../middleware/auth.js';
import { validate, validateParams, schemas } from '../middleware/validation.js';

const router = Router();

router.use(authenticate);

// Study plans routes
router.get('/', getStudyPlans);
router.post('/', validate(schemas.createStudyPlan), createStudyPlan);
router.put('/:id', validateParams(schemas.uuidParam), updateStudyPlan);
router.delete('/:id', validateParams(schemas.uuidParam), deleteStudyPlan);

// Tasks routes
router.get('/:id/tasks', validateParams(schemas.uuidParam), getTasks);
router.post('/:id/tasks', validateParams(schemas.uuidParam), validate(schemas.createTask), createTask);
router.put('/:id/tasks/:taskId', validateParams(schemas.uuidParam), validate(schemas.updateTask), updateTask);
router.delete('/tasks/:taskId', deleteTask);

// Habits routes
router.get('/habits', getHabits);
router.post('/habits', createHabit);
router.put('/habits/:id', validateParams(schemas.uuidParam), updateHabit);
router.delete('/habits/:id', validateParams(schemas.uuidParam), deleteHabit);

export default router;
