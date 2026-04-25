import { Router } from 'express';
import {
  getPlans,
  getMySubscription,
  subscribe,
  cancelSubscription,
  getTransactions
} from '../controllers/subscriptionController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// Public route
router.get('/plans', getPlans);

// Protected routes
router.use(authenticate);

router.get('/my', getMySubscription);
router.post('/subscribe', subscribe);
router.post('/cancel', cancelSubscription);
router.get('/transactions', getTransactions);

export default router;
