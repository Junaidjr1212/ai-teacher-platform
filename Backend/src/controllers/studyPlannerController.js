import { query } from '../config/database.js';
import logger from '../utils/logger.js';

export const getStudyPlans = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const plansResult = await query(
      `SELECT sp.*, 
              COUNT(t.id) FILTER (WHERE t.done = true) as completed_tasks,
              COUNT(t.id) as total_tasks
       FROM study_plans sp
       LEFT JOIN tasks t ON sp.id = t.study_plan_id
       WHERE sp.user_id = $1
       GROUP BY sp.id
       ORDER BY sp.created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    const countResult = await query(
      'SELECT COUNT(*) FROM study_plans WHERE user_id = $1',
      [userId]
    );

    res.json({
      success: true,
      data: plansResult.rows,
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

export const createStudyPlan = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { title, monthly_goals, weekly_focus, schedule_data } = req.body;

    const planResult = await query(
      `INSERT INTO study_plans (user_id, title, monthly_goals, weekly_focus, schedule_data)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [userId, title, monthly_goals || [], weekly_focus, schedule_data || {}]
    );

    res.status(201).json({
      success: true,
      message: 'Study plan created successfully',
      data: planResult.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

export const updateStudyPlan = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;
    const { title, monthly_goals, weekly_focus, schedule_data, progress } = req.body;

    // Verify ownership
    const planResult = await query(
      'SELECT * FROM study_plans WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (planResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Study plan not found',
        error: 'PLAN_NOT_FOUND'
      });
    }

    const updates = [];
    const values = [];
    let paramCount = 1;

    if (title !== undefined) {
      updates.push(`title = $${paramCount}`);
      values.push(title);
      paramCount++;
    }
    if (monthly_goals !== undefined) {
      updates.push(`monthly_goals = $${paramCount}`);
      values.push(monthly_goals);
      paramCount++;
    }
    if (weekly_focus !== undefined) {
      updates.push(`weekly_focus = $${paramCount}`);
      values.push(weekly_focus);
      paramCount++;
    }
    if (schedule_data !== undefined) {
      updates.push(`schedule_data = $${paramCount}`);
      values.push(schedule_data);
      paramCount++;
    }
    if (progress !== undefined) {
      updates.push(`progress = $${paramCount}`);
      values.push(progress);
      paramCount++;
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update',
        error: 'NO_UPDATES'
      });
    }

    values.push(id);

    const updateResult = await query(
      `UPDATE study_plans SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $${paramCount} RETURNING *`,
      values
    );

    res.json({
      success: true,
      message: 'Study plan updated successfully',
      data: updateResult.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

export const deleteStudyPlan = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    // Verify ownership
    const planResult = await query(
      'SELECT * FROM study_plans WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (planResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Study plan not found',
        error: 'PLAN_NOT_FOUND'
      });
    }

    await query('DELETE FROM study_plans WHERE id = $1', [id]);

    res.json({
      success: true,
      message: 'Study plan deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const getTasks = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    // Verify ownership
    const planResult = await query(
      'SELECT * FROM study_plans WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (planResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Study plan not found',
        error: 'PLAN_NOT_FOUND'
      });
    }

    const tasksResult = await query(
      'SELECT * FROM tasks WHERE study_plan_id = $1 ORDER BY created_at ASC',
      [id]
    );

    res.json({
      success: true,
      data: tasksResult.rows
    });
  } catch (error) {
    next(error);
  }
};

export const createTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;
    const { text } = req.body;

    // Verify ownership
    const planResult = await query(
      'SELECT * FROM study_plans WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (planResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Study plan not found',
        error: 'PLAN_NOT_FOUND'
      });
    }

    const taskResult = await query(
      'INSERT INTO tasks (study_plan_id, text) VALUES ($1, $2) RETURNING *',
      [id, text]
    );

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      data: taskResult.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

export const updateTask = async (req, res, next) => {
  try {
    const { id, taskId } = req.params;
    const userId = req.user.userId;
    const { done, text } = req.body;

    // Verify ownership through study plan
    const planResult = await query(
      `SELECT sp.* FROM study_plans sp
       JOIN tasks t ON t.study_plan_id = sp.id
       WHERE t.id = $1 AND sp.user_id = $2`,
      [taskId, userId]
    );

    if (planResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
        error: 'TASK_NOT_FOUND'
      });
    }

    const updates = [];
    const values = [];
    let paramCount = 1;

    if (done !== undefined) {
      updates.push(`done = $${paramCount}`);
      values.push(done);
      paramCount++;
    }
    if (text !== undefined) {
      updates.push(`text = $${paramCount}`);
      values.push(text);
      paramCount++;
    }

    values.push(taskId);

    const updateResult = await query(
      `UPDATE tasks SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $${paramCount} RETURNING *`,
      values
    );

    // Update plan progress
    await query(
      `UPDATE study_plans SET progress = (
        SELECT ROUND(100.0 * COUNT(*) FILTER (WHERE done = true) / NULLIF(COUNT(*), 0))
        FROM tasks WHERE study_plan_id = $1
      ) WHERE id = $1`,
      [id]
    );

    res.json({
      success: true,
      message: 'Task updated successfully',
      data: updateResult.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

export const deleteTask = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const userId = req.user.userId;

    // Verify ownership through study plan
    const planResult = await query(
      `SELECT sp.id FROM study_plans sp
       JOIN tasks t ON t.study_plan_id = sp.id
       WHERE t.id = $1 AND sp.user_id = $2`,
      [taskId, userId]
    );

    if (planResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
        error: 'TASK_NOT_FOUND'
      });
    }

    const planId = planResult.rows[0].id;

    await query('DELETE FROM tasks WHERE id = $1', [taskId]);

    // Update plan progress
    await query(
      `UPDATE study_plans SET progress = (
        SELECT ROUND(100.0 * COUNT(*) FILTER (WHERE done = true) / NULLIF(COUNT(*), 0))
        FROM tasks WHERE study_plan_id = $1
      ) WHERE id = $1`,
      [planId]
    );

    res.json({
      success: true,
      message: 'Task deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const getHabits = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const habitsResult = await query(
      'SELECT * FROM habits WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );

    res.json({
      success: true,
      data: habitsResult.rows
    });
  } catch (error) {
    next(error);
  }
};

export const createHabit = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { habit_name } = req.body;

    const habitResult = await query(
      'INSERT INTO habits (user_id, habit_name) VALUES ($1, $2) RETURNING *',
      [userId, habit_name]
    );

    res.status(201).json({
      success: true,
      message: 'Habit created successfully',
      data: habitResult.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

export const updateHabit = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;
    const { completed_dates, habit_name } = req.body;

    const updates = [];
    const values = [];
    let paramCount = 1;

    if (completed_dates !== undefined) {
      updates.push(`completed_dates = $${paramCount}`);
      values.push(completed_dates);
      paramCount++;
    }
    if (habit_name !== undefined) {
      updates.push(`habit_name = $${paramCount}`);
      values.push(habit_name);
      paramCount++;
    }

    values.push(id, userId);

    const updateResult = await query(
      `UPDATE habits SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $${paramCount} AND user_id = $${paramCount + 1} RETURNING *`,
      values
    );

    if (updateResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Habit not found',
        error: 'HABIT_NOT_FOUND'
      });
    }

    res.json({
      success: true,
      message: 'Habit updated successfully',
      data: updateResult.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

export const deleteHabit = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const deleteResult = await query(
      'DELETE FROM habits WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );

    if (deleteResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Habit not found',
        error: 'HABIT_NOT_FOUND'
      });
    }

    res.json({
      success: true,
      message: 'Habit deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

export default {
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
};
