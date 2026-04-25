import { query } from '../config/database.js';
import logger from '../utils/logger.js';

export const getReports = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const result = await query(
      `SELECT * FROM reports 
       WHERE user_id = $1 
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    const countResult = await query(
      'SELECT COUNT(*) FROM reports WHERE user_id = $1',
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

export const generateReport = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { report_type, title } = req.body;

    // Gather report data based on type
    let content = {};

    if (report_type === 'performance') {
      const quizStats = await query(
        `SELECT 
          COUNT(*) as total_quizzes,
          AVG(score::float / total_questions * 100) as avg_score,
          MAX(score::float / total_questions * 100) as best_score
         FROM quiz_attempts
         WHERE user_id = $1`,
        [userId]
      );

      const subjectStats = await query(
        `SELECT s.name, COUNT(qa.id) as quizzes, AVG(qa.score::float / qa.total_questions * 100) as avg
         FROM quiz_attempts qa
         JOIN quizzes q ON qa.quiz_id = q.id
         LEFT JOIN subjects s ON q.topic = s.name
         WHERE qa.user_id = $1
         GROUP BY s.name`,
        [userId]
      );

      content = {
        quiz_stats: quizStats.rows[0],
        subject_performance: subjectStats.rows
      };
    } else if (report_type === 'study') {
      const studyStats = await query(
        `SELECT 
          COALESCE(SUM(duration_minutes), 0) as total_minutes,
          COUNT(*) as total_sessions,
          AVG(duration_minutes) as avg_session
         FROM study_sessions
         WHERE user_id = $1`,
        [userId]
      );

      const dailyStats = await query(
        `SELECT session_date, SUM(duration_minutes) as minutes
         FROM study_sessions
         WHERE user_id = $1 AND session_date >= CURRENT_DATE - INTERVAL '30 days'
         GROUP BY session_date
         ORDER BY session_date`,
        [userId]
      );

      content = {
        study_stats: studyStats.rows[0],
        daily_breakdown: dailyStats.rows
      };
    }

    const result = await query(
      `INSERT INTO reports (user_id, report_type, title, content)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [userId, report_type, title, JSON.stringify(content)]
    );

    res.status(201).json({
      success: true,
      message: 'Report generated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

export const downloadReport = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const result = await query(
      'SELECT * FROM reports WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Report not found',
        error: 'REPORT_NOT_FOUND'
      });
    }

    const report = result.rows[0];

    // In a real implementation, this would generate and return a PDF
    // For now, return the report data as JSON
    res.json({
      success: true,
      data: report,
      download_url: `/api/reports/${id}/download` // Placeholder
    });
  } catch (error) {
    next(error);
  }
};

export default {
  getReports,
  generateReport,
  downloadReport
};
