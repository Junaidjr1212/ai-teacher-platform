import { Router } from 'express';
import {
  getMyAchievements,
  getAllAchievements,
  unlockAchievement
} from '../controllers/achievementsController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', getMyAchievements);
router.get('/all', getAllAchievements);
router.post('/unlock', unlockAchievement);

export default router;
