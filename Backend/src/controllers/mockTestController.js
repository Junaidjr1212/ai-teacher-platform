import { query } from '../config/database.js';
import logger from '../utils/logger.js';

export const getMockTests = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, difficulty, subject_id } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE (mt.is_public = true OR mt.created_by = $1)';
    const params = [req.user.userId];
    let paramCount = 2;

    if (difficulty) {
      whereClause += ` AND mt.difficulty = $${paramCount}`;
      params.push(difficulty);
      paramCount++;
    }

    if (subject_id) {
      whereClause += ` AND mt.subject_id = $${paramCount}`;
      params.push(subject_id);
      paramCount++;
    }

    params.push(limit, offset);

    const result = await query(
      `SELECT mt.*, s.name as subject_name,
              (SELECT COUNT(*) FROM mock_test_questions WHERE mock_test_id = mt.id) as question_count
       FROM mock_tests mt
       LEFT JOIN subjects s ON mt.subject_id = s.id
       ${whereClause}
       ORDER BY mt.created_at DESC
       LIMIT $${paramCount} OFFSET $${paramCount + 1}`,
      params
    );

    const countResult = await query(
      `SELECT COUNT(*) FROM mock_tests mt ${whereClause.replace(/\$\d+/g, (match) => {
        const num = parseInt(match.substring(1));
        return num <= params.length - 2 ? match : '';
      })}`,
      params.slice(0, -2)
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

export const getMockTestById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const testResult = await query(
      `SELECT mt.*, s.name as subject_name
       FROM mock_tests mt
       LEFT JOIN subjects s ON mt.subject_id = s.id
       WHERE mt.id = $1`,
      [id]
    );

    if (testResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Mock test not found',
        error: 'TEST_NOT_FOUND'
      });
    }

    const test = testResult.rows[0];

    // Get questions (without correct answers)
    const questionsResult = await query(
      `SELECT id, question_text, options, marks
       FROM mock_test_questions
       WHERE mock_test_id = $1
       ORDER BY id`,
      [id]
    );

    res.json({
      success: true,
      data: {
        ...test,
        questions: questionsResult.rows
      }
    });
  } catch (error) {
    next(error);
  }
};

export const startMockTest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    // Check if test exists
    const testResult = await query(
      'SELECT * FROM mock_tests WHERE id = $1',
      [id]
    );

    if (testResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Mock test not found',
        error: 'TEST_NOT_FOUND'
      });
    }

    // Check for incomplete attempt
    const existingResult = await query(
      `SELECT * FROM mock_test_attempts 
       WHERE user_id = $1 AND mock_test_id = $2 AND completed_at IS NULL`,
      [userId, id]
    );

    if (existingResult.rows.length > 0) {
      return res.json({
        success: true,
        message: 'Resuming existing attempt',
        data: existingResult.rows[0]
      });
    }

    // Create new attempt
    const attemptResult = await query(
      `INSERT INTO mock_test_attempts (user_id, mock_test_id)
       VALUES ($1, $2) RETURNING *`,
      [userId, id]
    );

    res.status(201).json({
      success: true,
      message: 'Mock test started',
      data: attemptResult.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

export const submitMockTest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;
    const { answers, time_taken } = req.body;

    // Get test details with questions
    const testResult = await query(
      `SELECT mt.*, 
              (SELECT json_agg(json_build_object('id', id, 'correct_answer', correct_answer, 'marks', marks))
               FROM mock_test_questions WHERE mock_test_id = mt.id) as questions
       FROM mock_tests mt
       WHERE mt.id = $1`,
      [id]
    );

    if (testResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Mock test not found',
        error: 'TEST_NOT_FOUND'
      });
    }

    const test = testResult.rows[0];
    const questions = test.questions || [];

    // Calculate score
    let score = 0;
    let totalMarks = 0;

    for (const question of questions) {
      totalMarks += question.marks;
      const answer = answers.find(a => a.questionId === question.id);
      if (answer && answer.answer === question.correct_answer) {
        score += question.marks;
      }
    }

    const percentage = totalMarks > 0 ? (score / totalMarks) * 100 : 0;
    const passed = percentage >= test.passing_marks;

    // Update attempt
    const attemptResult = await query(
      `UPDATE mock_test_attempts 
       SET score = $1, total_marks = $2, percentage = $3, passed = $4, 
           answers = $5, time_taken = $6, completed_at = CURRENT_TIMESTAMP
       WHERE user_id = $7 AND mock_test_id = $8 AND completed_at IS NULL
       RETURNING *`,
      [score, totalMarks, percentage, passed, JSON.stringify(answers), time_taken, userId, id]
    );

    res.json({
      success: true,
      message: 'Mock test submitted successfully',
      data: {
        attempt: attemptResult.rows[0],
        score,
        total_marks: totalMarks,
        percentage: Math.round(percentage * 100) / 100,
        passed
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getResults = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const result = await query(
      `SELECT mta.*, mt.title, mt.subject_id, s.name as subject_name
       FROM mock_test_attempts mta
       JOIN mock_tests mt ON mta.mock_test_id = mt.id
       LEFT JOIN subjects s ON mt.subject_id = s.id
       WHERE mta.user_id = $1 AND mta.completed_at IS NOT NULL
       ORDER BY mta.completed_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    const countResult = await query(
      'SELECT COUNT(*) FROM mock_test_attempts WHERE user_id = $1 AND completed_at IS NOT NULL',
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
  getMockTests,
  getMockTestById,
  startMockTest,
  submitMockTest,
  getResults
};
