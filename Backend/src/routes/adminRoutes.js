import { Router } from 'express';
import {
  getDashboardStats,
  getAllUsers,
  updateUser,
  deleteUser,
  getAllCourses,
  createCourse,
  updateCourse,
  deleteCourse,
  getAllTransactions,
  getSystemReports,
  getAdminLogs,
  updateSystemSettings
} from '../controllers/adminController.js';
import { authenticate } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/roleCheck.js';
import { validateParams, schemas } from '../middleware/validation.js';

const router = Router();

// All admin routes require admin role
router.use(authenticate);
router.use(requireAdmin);

// Dashboard
router.get('/dashboard', getDashboardStats);

// Users management
router.get('/users', getAllUsers);
router.put('/users/:id', validateParams(schemas.uuidParam), updateUser);
router.delete('/users/:id', validateParams(schemas.uuidParam), deleteUser);

// Courses management
router.get('/courses', getAllCourses);
router.post('/courses', createCourse);
router.put('/courses/:id', validateParams(schemas.uuidParam), updateCourse);
router.delete('/courses/:id', validateParams(schemas.uuidParam), deleteCourse);

// Transactions
router.get('/transactions', getAllTransactions);

// Reports and logs
router.get('/reports', getSystemReports);
router.get('/logs', getAdminLogs);

// Settings
router.put('/settings', updateSystemSettings);

export default router;
