import { Router } from 'express';

import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import settingsRoutes from './settingsRoutes.js';
import chatRoutes from './chatRoutes.js';
import quizRoutes from './quizRoutes.js';
import studyPlannerRoutes from './studyPlannerRoutes.js';
import notesRoutes from './notesRoutes.js';
import analyticsRoutes from './analyticsRoutes.js';
import subscriptionRoutes from './subscriptionRoutes.js';
import achievementsRoutes from './achievementsRoutes.js';
import reportsRoutes from './reportsRoutes.js';
import mockTestRoutes from './mockTestRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import adminRoutes from './adminRoutes.js';

const router = Router();

// API Routes
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/settings', settingsRoutes);
router.use('/chat', chatRoutes);
router.use('/quizzes', quizRoutes);
router.use('/study-planner', studyPlannerRoutes);
router.use('/notes', notesRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/subscriptions', subscriptionRoutes);
router.use('/achievements', achievementsRoutes);
router.use('/reports', reportsRoutes);
router.use('/mock-tests', mockTestRoutes);
router.use('/notifications', notificationRoutes);
router.use('/admin', adminRoutes);

export default router;
