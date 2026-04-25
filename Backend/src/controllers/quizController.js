import { query } from '../config/database.js';
import logger from '../utils/logger.js';

export const getAllQuizzes = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, difficulty, topic, search } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE (q.is_public = true OR q.created_by = $1)';
    const params = [req.user.userId];
    let paramCount = 2;

    if (difficulty) {
      whereClause += ` AND q.difficulty = $${paramCount}`;
      params.push(difficulty);
      paramCount++;
    }

    if (topic) {
      whereClause += ` AND q.topic ILIKE $${paramCount}`;
      params.push(`%${topic}%`);
      paramCount++;
    }

    if (search) {
      whereClause += ` AND q.title ILIKE $${paramCount}`;
      params.push(`%${search}%`);
      paramCount++;
    }

    params.push(limit, offset);

    const quizzesResult = await query(
      `SELECT q.*, u.name as created_by_name,
              (SELECT COUNT(*) FROM questions WHERE quiz_id = q.id) as question_count
       FROM quizzes q
       LEFT JOIN users u ON q.created_by = u.id
       ${whereClause}
       ORDER BY q.created_at DESC
       LIMIT $${paramCount} OFFSET $${paramCount + 1}`,
      params
    );

    const countResult = await query(
      `SELECT COUNT(*) FROM quizzes q ${whereClause.replace(/\$\d+/g, (match) => {
        const num = parseInt(match.substring(1));
        return num <= params.length - 2 ? match : '';
      })}`,
      params.slice(0, -2)
    );

    res.json({
      success: true,
      data: quizzesResult.rows,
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

export const getQuizById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const quizResult = await query(
      `SELECT q.*, u.name as created_by_name
       FROM quizzes q
       LEFT JOIN users u ON q.created_by = u.id
       WHERE q.id = $1`,
      [id]
    );

    if (quizResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found',
        error: 'QUIZ_NOT_FOUND'
      });
    }

    const quiz = quizResult.rows[0];

    // Get questions (without correct answers for non-creators)
    let questionsQuery = 'SELECT id, question_text, options';
    if (quiz.created_by === req.user.userId || req.user.role === 'admin') {
      questionsQuery += ', correct_answer, explanation';
    }
    questionsQuery += ' FROM questions WHERE quiz_id = $1 ORDER BY id';

    const questionsResult = await query(questionsQuery, [id]);

    res.json({
      success: true,
      data: {
        ...quiz,
        questions: questionsResult.rows
      }
    });
  } catch (error) {
    next(error);
  }
};

export const createQuiz = async (req, res, next) => {
  try {
    const { title, topic, difficulty, is_public, time_limit, questions } = req.body;
    const userId = req.user.userId;

    // Create quiz
    const quizResult = await query(
      `INSERT INTO quizzes (title, topic, difficulty, created_by, is_public, time_limit)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [title, topic, difficulty, userId, is_public, time_limit]
    );

    const quiz = quizResult.rows[0];

    // Add questions if provided
    if (questions && questions.length > 0) {
      for (const q of questions) {
        await query(
          `INSERT INTO questions (quiz_id, question_text, options, correct_answer, explanation)
           VALUES ($1, $2, $3, $4, $5)`,
          [quiz.id, q.question_text, q.options, q.correct_answer, q.explanation]
        );
      }
    }

    res.status(201).json({
      success: true,
      message: 'Quiz created successfully',
      data: quiz
    });
  } catch (error) {
    next(error);
  }
};

export const updateQuiz = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, topic, difficulty, is_public, time_limit } = req.body;
    const userId = req.user.userId;

    // Check if quiz exists and user has permission
    const quizResult = await query(
      'SELECT * FROM quizzes WHERE id = $1',
      [id]
    );

    if (quizResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found',
        error: 'QUIZ_NOT_FOUND'
      });
    }

    const quiz = quizResult.rows[0];

    // Only creator or admin can update
    if (quiz.created_by !== userId && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update this quiz',
        error: 'FORBIDDEN'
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
    if (topic !== undefined) {
      updates.push(`topic = $${paramCount}`);
      values.push(topic);
      paramCount++;
    }
    if (difficulty !== undefined) {
      updates.push(`difficulty = $${paramCount}`);
      values.push(difficulty);
      paramCount++;
    }
    if (is_public !== undefined) {
      updates.push(`is_public = $${paramCount}`);
      values.push(is_public);
      paramCount++;
    }
    if (time_limit !== undefined) {
      updates.push(`time_limit = $${paramCount}`);
      values.push(time_limit);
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
      `UPDATE quizzes SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $${paramCount} RETURNING *`,
      values
    );

    res.json({
      success: true,
      message: 'Quiz updated successfully',
      data: updateResult.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

export const deleteQuiz = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    // Check if quiz exists and user has permission
    const quizResult = await query(
      'SELECT * FROM quizzes WHERE id = $1',
      [id]
    );

    if (quizResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found',
        error: 'QUIZ_NOT_FOUND'
      });
    }

    const quiz = quizResult.rows[0];

    // Only creator or admin can delete
    if (quiz.created_by !== userId && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to delete this quiz',
        error: 'FORBIDDEN'
      });
    }

    await query('DELETE FROM quizzes WHERE id = $1', [id]);

    res.json({
      success: true,
      message: 'Quiz deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const submitAttempt = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { answers, time_taken } = req.body;
    const userId = req.user.userId;

    // Get quiz questions with correct answers
    const questionsResult = await query(
      'SELECT id, correct_answer FROM questions WHERE quiz_id = $1',
      [id]
    );

    if (questionsResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found or has no questions',
        error: 'QUIZ_NOT_FOUND'
      });
    }

    const questions = questionsResult.rows;
    let correctCount = 0;

    // Calculate score
    for (const answer of answers) {
      const question = questions.find(q => q.id === answer.questionId);
      if (question && question.correct_answer === answer.answer) {
        correctCount++;
      }
    }

    // Store attempt
    const attemptResult = await query(
      `INSERT INTO quiz_attempts (user_id, quiz_id, score, total_questions, answers, time_taken)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [userId, id, correctCount, questions.length, JSON.stringify(answers), time_taken]
    );

    res.json({
      success: true,
      message: 'Quiz submitted successfully',
      data: {
        attempt: attemptResult.rows[0],
        score: correctCount,
        total: questions.length,
        percentage: Math.round((correctCount / questions.length) * 100)
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getAttempts = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const attemptsResult = await query(
      `SELECT qa.*, q.title as quiz_title, q.topic
       FROM quiz_attempts qa
       JOIN quizzes q ON qa.quiz_id = q.id
       WHERE qa.user_id = $1
       ORDER BY qa.completed_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    const countResult = await query(
      'SELECT COUNT(*) FROM quiz_attempts WHERE user_id = $1',
      [userId]
    );

    res.json({
      success: true,
      data: attemptsResult.rows,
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

export const getAttemptById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const attemptResult = await query(
      `SELECT qa.*, q.title as quiz_title, q.topic
       FROM quiz_attempts qa
       JOIN quizzes q ON qa.quiz_id = q.id
       WHERE qa.id = $1 AND qa.user_id = $2`,
      [id, userId]
    );

    if (attemptResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Attempt not found',
        error: 'ATTEMPT_NOT_FOUND'
      });
    }

    res.json({
      success: true,
      data: attemptResult.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

export default {
  getAllQuizzes,
  getQuizById,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  submitAttempt,
  getAttempts,
  getAttemptById
};
