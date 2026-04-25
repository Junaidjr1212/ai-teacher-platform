import { Router } from 'express';
import {
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  updateUserStatus,
  getUserStats
} from '../controllers/userController.js';
import { authenticate } from '../middleware/auth.js';
import { requireAdmin, requireOwnershipOrRole } from '../middleware/roleCheck.js';
import { validateParams, schemas } from '../middleware/validation.js';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Admin only routes
router.get('/stats', requireAdmin, getUserStats);
router.get('/', requireAdmin, getAllUsers);

// Routes that require admin or ownership
router.get('/:id', validateParams(schemas.uuidParam), requireOwnershipOrRole(['admin']), getUserById);
router.put('/:id', validateParams(schemas.uuidParam), requireOwnershipOrRole(['admin']), updateUser);
router.delete('/:id', validateParams(schemas.uuidParam), requireAdmin, deleteUser);
router.put('/:id/status', validateParams(schemas.uuidParam), requireAdmin, updateUserStatus);

export default router;
