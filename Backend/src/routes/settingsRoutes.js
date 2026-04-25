import { Router } from 'express';
import {
  getSettings,
  updateSettings,
  getProfile,
  updateProfile,
  updatePreferences,
  updateSubjects,
  getSubjects
} from '../controllers/settingsController.js';
import { authenticate } from '../middleware/auth.js';
import { validate, schemas } from '../middleware/validation.js';

const router = Router();

router.use(authenticate);

// Settings routes
router.get('/', getSettings);
router.put('/', validate(schemas.updateSettings), updateSettings);

// Profile routes
router.get('/profile', getProfile);
router.put('/profile', updateProfile);

// Preferences routes
router.put('/preferences', validate(schemas.updatePreferences), updatePreferences);

// Subjects routes
router.get('/subjects', getSubjects);
router.put('/subjects', updateSubjects);

export default router;
