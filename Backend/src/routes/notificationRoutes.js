import { Router } from 'express';
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification
} from '../controllers/notificationController.js';
import { authenticate } from '../middleware/auth.js';
import { validateParams, schemas } from '../middleware/validation.js';

const router = Router();

router.use(authenticate);

router.get('/', getNotifications);
router.put('/:id/read', validateParams(schemas.uuidParam), markAsRead);
router.put('/read-all', markAllAsRead);
router.delete('/:id', validateParams(schemas.uuidParam), deleteNotification);

export default router;
