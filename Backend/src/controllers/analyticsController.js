import { query } from '../config/database.js';
import logger from '../utils/logger.js';

export const getDashboardAnalytics = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    // Get study hours
    const studyHoursResult = await query(
      `SELECT COALESCE(SUM(duration_minutes), 0) as total_minutes,
              COUNT(*) as session_count
       FROM study_sessions
       WHERE user_id = $1 AND session_date >= CURRENT_DATE - INTERVAL '30 days'`,
      [userId]
    );

    // Get quizzes completed
    const quizzesResult = await query(
      `SELECT COUNT(*) as total,
              COALESCE(AVG(score::float / total_questions * 100), 0) as avg_score
       FROM quiz_attempts
       WHERE user_id = $1 AND completed_at >= CURRENT_DATE - INTERVAL '30 days'`,
      [userId]
    );

    // Get AI questions asked
    const aiQuestionsResult = await query(
      `SELECT COUNT(*) as total
       FROM chat_messages
       WHERE role = 'user' AND session_id IN (
         SELECT id FROM chat_sessions WHERE user_id = $1
       )`,
      [userId]
    );

    // Get weekly study data
    const weeklyResult = await query(
      `SELECT DATE_TRUNC('day', session_date) as day,
              SUM(duration_minutes) as minutes
       FROM study_sessions
       WHERE user_id = $1 AND session_date >= CURRENT_DATE - INTERVAL '7 days'
       GROUP BY DATE_TRUNC('day', session_date)
       ORDER BY day`,
      [userId]
    );

    // Get subject-wise progress
    const subjectsResult = await query(
      `SELECT s.name,
              COALESCE(SUM(ss.duration_minutes), 0) as study_minutes,
              COUNT(DISTINCT qa.id) as quizzes_taken,
              COALESCE(AVG(qa.score::float / qa.total_questions * 100), 0) as avg_score
       FROM subjects s
       LEFT JOIN study_sessions ss ON s.id = ss.subject_id AND ss.user_id = $1
       LEFT JOIN quiz_attempts qa ON qa.user_id = $1
       GROUP BY s.id, s.name
       ORDER BY study_minutes DESC
       LIMIT 5`,
      [userId]
    );

    res.json({
      success: true,
      data: {
        study_hours: Math.round(studyHoursResult.rows[0].total_minutes / 60 * 10) / 10,
        quizzes_completed: parseInt(quizzesResult.rows[0].total),
        avg_quiz_score: Math.round(quizzesResult.rows[0].avg_score * 10) / 10,
        ai_questions: parseInt(aiQuestionsResult.rows[0].total),
        weekly_data: weeklyResult.rows,
        subject_progress: subjectsResult.rows
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getPerformanceData = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { period = 'weekly' } = req.query;

    let interval, groupBy;
    switch (period) {
      case 'monthly':
        interval = '30 days';
        groupBy = 'week';
        break;
      case 'yearly':
        interval = '365 days';
        groupBy = 'month';
        break;
      default:
        interval = '7 days';
        groupBy = 'day';
    }

    const performanceResult = await query(
      `SELECT DATE_TRUNC($1, completed_at) as period,
              COUNT(*) as quizzes_completed,
              AVG(score::float / total_questions * 100) as avg_score,
              MAX(score::float / total_questions * 100) as best_score
       FROM quiz_attempts
       WHERE user_id = $2 AND completed_at >= CURRENT_DATE - INTERVAL '${interval}'
       GROUP BY DATE_TRUNC($1, completed_at)
       ORDER BY period`,
      [groupBy, userId]
    );

    res.json({
      success: true,
      data: performanceResult.rows
    });
  } catch (error) {
    next(error);
  }
};

export const getSubjectAnalytics = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const result = await query(
      `SELECT s.name,
              COALESCE(SUM(ss.duration_minutes), 0) as study_minutes,
              COUNT(DISTINCT qa.id) as quizzes_taken,
              COALESCE(AVG(qa.score::float / NULLIF(qa.total_questions, 0) * 100), 0) as avg_score,
              COUNT(DISTINCT n.id) as notes_count
       FROM subjects s
       LEFT JOIN study_sessions ss ON s.id = ss.subject_id AND ss.user_id = $1
       LEFT JOIN quiz_attempts qa ON qa.user_id = $1
       LEFT JOIN notes n ON n.subject_id = s.id AND n.user_id = $1
       GROUP BY s.id, s.name
       ORDER BY study_minutes DESC`,
      [userId]
    );

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    next(error);
  }
};

export const getStudyTimeData = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { days = 30 } = req.query;

    const result = await query(
      `SELECT session_date,
              SUM(duration_minutes) as total_minutes,
              COUNT(*) as session_count
       FROM study_sessions
       WHERE user_id = $1 AND session_date >= CURRENT_DATE - INTERVAL '${days} days'
       GROUP BY session_date
       ORDER BY session_date`,
      [userId]
    );

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    next(error);
  }
};

export const trackStudySession = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { subject_id, duration_minutes, session_date } = req.body;

    const result = await query(
      `INSERT INTO study_sessions (user_id, subject_id, duration_minutes, session_date)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [userId, subject_id, duration_minutes, session_date || new Date()]
    );

    res.status(201).json({
      success: true,
      message: 'Study session tracked successfully',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

export const exportReport = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    // Get comprehensive data for report
    const userResult = await query(
      'SELECT name, email, created_at FROM users WHERE id = $1',
      [userId]
    );

    const studyResult = await query(
      `SELECT COALESCE(SUM(duration_minutes), 0) as total_minutes
       FROM study_sessions WHERE user_id = $1`,
      [userId]
    );

    const quizResult = await query(
      `SELECT COUNT(*) as total_quizzes,
              COALESCE(AVG(score::float / total_questions * 100), 0) as avg_score
       FROM quiz_attempts WHERE user_id = $1`,
      [userId]
    );

    const reportData = {
      user: userResult.rows[0],
      total_study_hours: Math.round(studyResult.rows[0].total_minutes / 60 * 10) / 10,
      total_quizzes: parseInt(quizResult.rows[0].total_quizzes),
      avg_score: Math.round(quizResult.rows[0].avg_score * 10) / 10,
      generated_at: new Date().toISOString()
    };

    // In a real implementation, this would generate a PDF
    // For now, return JSON that can be used by frontend to generate PDF
    res.json({
      success: true,
      message: 'Report data generated',
      data: reportData
    });
  } catch (error) {
    next(error);
  }
};

export default {
  getDashboardAnalytics,
  getPerformanceData,
  getSubjectAnalytics,
  getStudyTimeData,
  trackStudySession,
  exportReport
};
