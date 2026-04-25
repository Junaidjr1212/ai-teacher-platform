import { query } from '../config/database.js';
import logger from '../utils/logger.js';

export const getPlans = async (req, res, next) => {
  try {
    const result = await query(
      'SELECT * FROM subscription_plans WHERE is_active = true ORDER BY price ASC'
    );

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    next(error);
  }
};

export const getMySubscription = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const result = await query(
      `SELECT us.*, sp.name as plan_name, sp.price, sp.features, sp.duration_days
       FROM user_subscriptions us
       JOIN subscription_plans sp ON us.plan_id = sp.id
       WHERE us.user_id = $1 AND us.status = 'active'
       ORDER BY us.created_at DESC
       LIMIT 1`,
      [userId]
    );

    res.json({
      success: true,
      data: result.rows[0] || null
    });
  } catch (error) {
    next(error);
  }
};

export const subscribe = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { plan_id, payment_method } = req.body;

    // Get plan details
    const planResult = await query(
      'SELECT * FROM subscription_plans WHERE id = $1 AND is_active = true',
      [plan_id]
    );

    if (planResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Subscription plan not found',
        error: 'PLAN_NOT_FOUND'
      });
    }

    const plan = planResult.rows[0];

    // Check for existing active subscription
    const existingResult = await query(
      `SELECT * FROM user_subscriptions 
       WHERE user_id = $1 AND status = 'active' AND expires_at > CURRENT_TIMESTAMP`,
      [userId]
    );

    if (existingResult.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'You already have an active subscription',
        error: 'ACTIVE_SUBSCRIPTION_EXISTS'
      });
    }

    // Calculate expiry date
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + plan.duration_days);

    // Create subscription
    const subscriptionResult = await query(
      `INSERT INTO user_subscriptions (user_id, plan_id, expires_at)
       VALUES ($1, $2, $3) RETURNING *`,
      [userId, plan_id, expiresAt]
    );

    // Create transaction record
    const transactionResult = await query(
      `INSERT INTO transactions (user_id, subscription_id, amount, currency, payment_method, status)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [userId, subscriptionResult.rows[0].id, plan.price, plan.currency, payment_method, 'completed']
    );

    res.status(201).json({
      success: true,
      message: 'Subscription created successfully',
      data: {
        subscription: subscriptionResult.rows[0],
        transaction: transactionResult.rows[0]
      }
    });
  } catch (error) {
    next(error);
  }
};

export const cancelSubscription = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const result = await query(
      `UPDATE user_subscriptions 
       SET status = 'cancelled', cancelled_at = CURRENT_TIMESTAMP
       WHERE user_id = $1 AND status = 'active'
       RETURNING *`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No active subscription found',
        error: 'NO_ACTIVE_SUBSCRIPTION'
      });
    }

    res.json({
      success: true,
      message: 'Subscription cancelled successfully',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

export const getTransactions = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const result = await query(
      `SELECT t.*, sp.name as plan_name
       FROM transactions t
       LEFT JOIN user_subscriptions us ON t.subscription_id = us.id
       LEFT JOIN subscription_plans sp ON us.plan_id = sp.id
       WHERE t.user_id = $1
       ORDER BY t.transaction_date DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    const countResult = await query(
      'SELECT COUNT(*) FROM transactions WHERE user_id = $1',
      [userId]
    );

    res.json({
      success: true,
      data: result.rows,
      meta: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].count)
      }
    });
  } catch (error) {
    next(error);
  }
};

export default {
  getPlans,
  getMySubscription,
  subscribe,
  cancelSubscription,
  getTransactions
};
