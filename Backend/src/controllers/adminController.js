import { query } from '../config/database.js';
import logger from '../utils/logger.js';
import User from '../models/User.js';

export const getDashboardStats = async (req, res, next) => {
  try {
    // User stats
    const userStats = await User.getStats();

    // Revenue stats
    const revenueResult = await query(
      `SELECT 
        COALESCE(SUM(amount), 0) as total_revenue,
        COUNT(*) as total_transactions
       FROM transactions 
       WHERE status = 'completed'`
    );

    // Quiz stats
    const quizResult = await query(
      `SELECT 
        COUNT(*) as total_quizzes,
        COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '30 days') as new_quizzes
       FROM quizzes`
    );

    // Study session stats
    const studyResult = await query(
      `SELECT 
        COALESCE(SUM(duration_minutes), 0) as total_minutes,
        COUNT(*) as total_sessions
       FROM study_sessions
       WHERE session_date >= CURRENT_DATE - INTERVAL '30 days'`
    );

    // Recent activity
    const activityResult = await query(
      `SELECT al.*, u.name as admin_name
       FROM admin_logs al
       JOIN users u ON al.admin_id = u.id
       ORDER BY al.created_at DESC
       LIMIT 10`
    );

    res.json({
      success: true,
      data: {
        users: userStats,
        revenue: {
          total: parseFloat(revenueResult.rows[0].total_revenue),
          transactions: parseInt(revenueResult.rows[0].total_transactions)
        },
        quizzes: quizResult.rows[0],
        study_sessions: {
          total_hours: Math.round(studyResult.rows[0].total_minutes / 60 * 10) / 10,
          total_sessions: parseInt(studyResult.rows[0].total_sessions)
        },
        recent_activity: activityResult.rows
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getAllUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, role, status, search } = req.query;
    
    const result = await User.getAll({ 
      page: parseInt(page), 
      limit: parseInt(limit), 
      role, 
      status, 
      search 
    });

    res.json({
      success: true,
      data: result.users,
      meta: result.pagination
    });
  } catch (error) {
    next(error);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, phone, bio, status, role } = req.body;

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (phone !== undefined) updateData.phone = phone;
    if (bio !== undefined) updateData.bio = bio;
    if (status !== undefined) updateData.status = status;
    if (role !== undefined) updateData.role = role;

    const updatedUser = await User.update(id, updateData);

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        error: 'USER_NOT_FOUND'
      });
    }

    // Log admin action
    await query(
      `INSERT INTO admin_logs (admin_id, action, target_type, target_id, details) 
       VALUES ($1, $2, $3, $4, $5)`,
      [req.user.userId, 'ADMIN_UPDATE_USER', 'user', id, JSON.stringify(updateData)]
    );

    res.json({
      success: true,
      message: 'User updated successfully',
      data: updatedUser
    });
  } catch (error) {
    next(error);
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Prevent deleting self
    if (req.user.userId === id) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete your own account',
        error: 'CANNOT_DELETE_SELF'
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        error: 'USER_NOT_FOUND'
      });
    }

    await User.delete(id);

    // Log admin action
    await query(
      `INSERT INTO admin_logs (admin_id, action, target_type, target_id, details) 
       VALUES ($1, $2, $3, $4, $5)`,
      [req.user.userId, 'ADMIN_DELETE_USER', 'user', id, JSON.stringify({ email: user.email })]
    );

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const getAllCourses = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const result = await query(
      `SELECT c.*, s.name as subject_name, u.name as created_by_name
       FROM courses c
       LEFT JOIN subjects s ON c.subject_id = s.id
       LEFT JOIN users u ON c.created_by = u.id
       ORDER BY c.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const countResult = await query('SELECT COUNT(*) FROM courses');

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

export const createCourse = async (req, res, next) => {
  try {
    const { title, description, subject_id, difficulty, content } = req.body;
    const userId = req.user.userId;

    const result = await query(
      `INSERT INTO courses (title, description, subject_id, difficulty, content, created_by)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [title, description, subject_id, difficulty, content, userId]
    );

    // Log admin action
    await query(
      `INSERT INTO admin_logs (admin_id, action, target_type, target_id, details) 
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, 'CREATE_COURSE', 'course', result.rows[0].id, JSON.stringify({ title })]
    );

    res.status(201).json({
      success: true,
      message: 'Course created successfully',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

export const updateCourse = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, subject_id, difficulty, content, status } = req.body;

    const updates = [];
    const values = [];
    let paramCount = 1;

    if (title !== undefined) {
      updates.push(`title = $${paramCount}`);
      values.push(title);
      paramCount++;
    }
    if (description !== undefined) {
      updates.push(`description = $${paramCount}`);
      values.push(description);
      paramCount++;
    }
    if (subject_id !== undefined) {
      updates.push(`subject_id = $${paramCount}`);
      values.push(subject_id);
      paramCount++;
    }
    if (difficulty !== undefined) {
      updates.push(`difficulty = $${paramCount}`);
      values.push(difficulty);
      paramCount++;
    }
    if (content !== undefined) {
      updates.push(`content = $${paramCount}`);
      values.push(content);
      paramCount++;
    }
    if (status !== undefined) {
      updates.push(`status = $${paramCount}`);
      values.push(status);
      paramCount++;
    }

    values.push(id);

    const result = await query(
      `UPDATE courses SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $${paramCount} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
        error: 'COURSE_NOT_FOUND'
      });
    }

    res.json({
      success: true,
      message: 'Course updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

export const deleteCourse = async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query(
      'DELETE FROM courses WHERE id = $1 RETURNING id',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
        error: 'COURSE_NOT_FOUND'
      });
    }

    res.json({
      success: true,
      message: 'Course deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const getAllTransactions = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const result = await query(
      `SELECT t.*, u.name as user_name, u.email as user_email, sp.name as plan_name
       FROM transactions t
       JOIN users u ON t.user_id = u.id
       LEFT JOIN user_subscriptions us ON t.subscription_id = us.id
       LEFT JOIN subscription_plans sp ON us.plan_id = sp.id
       ORDER BY t.transaction_date DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const countResult = await query('SELECT COUNT(*) FROM transactions');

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

export const getSystemReports = async (req, res, next) => {
  try {
    // Daily user registrations for last 30 days
    const dailyUsers = await query(
      `SELECT DATE(created_at) as date, COUNT(*) as count
       FROM users
       WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
       GROUP BY DATE(created_at)
       ORDER BY date`
    );

    // Daily revenue for last 30 days
    const dailyRevenue = await query(
      `SELECT DATE(transaction_date) as date, SUM(amount) as total
       FROM transactions
       WHERE status = 'completed' AND transaction_date >= CURRENT_DATE - INTERVAL '30 days'
       GROUP BY DATE(transaction_date)
       ORDER BY date`
    );

    // Subject popularity
    const subjectStats = await query(
      `SELECT s.name, COUNT(ss.id) as session_count, SUM(ss.duration_minutes) as total_minutes
       FROM subjects s
       LEFT JOIN study_sessions ss ON s.id = ss.subject_id
       GROUP BY s.id, s.name
       ORDER BY total_minutes DESC NULLS LAST`
    );

    res.json({
      success: true,
      data: {
        daily_users: dailyUsers.rows,
        daily_revenue: dailyRevenue.rows,
        subject_stats: subjectStats.rows
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    const result = await query(
      `SELECT al.*, u.name as admin_name
       FROM admin_logs al
       JOIN users u ON al.admin_id = u.id
       ORDER BY al.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const countResult = await query('SELECT COUNT(*) FROM admin_logs');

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

export const updateSystemSettings = async (req, res, next) => {
  try {
    const { settings } = req.body;

    for (const [key, value] of Object.entries(settings)) {
      await query(
        `INSERT INTO system_settings (setting_key, setting_value, updated_at)
         VALUES ($1, $2, CURRENT_TIMESTAMP)
         ON CONFLICT (setting_key) 
         DO UPDATE SET setting_value = $2, updated_at = CURRENT_TIMESTAMP`,
        [key, value]
      );
    }

    res.json({
      success: true,
      message: 'Settings updated successfully'
    });
  } catch (error) {
    next(error);
  }
};

export default {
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
};
