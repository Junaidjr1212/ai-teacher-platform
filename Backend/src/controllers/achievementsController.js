import { query } from '../config/database.js';
import logger from '../utils/logger.js';

export const getMyAchievements = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const result = await query(
      `SELECT * FROM achievements 
       WHERE user_id = $1 
       ORDER BY unlocked_at DESC`,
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

export const getAllAchievements = async (req, res, next) => {
  try {
    // This would typically come from a predefined list or database
    const achievements = [
      {
        type: 'first_quiz',
        title: 'First Steps',
        description: 'Complete your first quiz',
        icon: 'trophy'
      },
      {
        type: 'quiz_master',
        title: 'Quiz Master',
        description: 'Complete 10 quizzes with 80%+ score',
        icon: 'medal'
      },
      {
        type: 'study_streak',
        title: 'Study Streak',
        description: 'Study for 7 consecutive days',
        icon: 'fire'
      },
      {
        type: 'ai_explorer',
        title: 'AI Explorer',
        description: 'Ask 50 questions to the AI tutor',
        icon: 'robot'
      },
      {
        type: 'note_taker',
        title: 'Note Taker',
        description: 'Create 20 study notes',
        icon: 'book'
      },
      {
        type: 'perfectionist',
        title: 'Perfectionist',
        description: 'Score 100% on any quiz',
        icon: 'star'
      },
      {
        type: 'dedicated_learner',
        title: 'Dedicated Learner',
        description: 'Study for 50 hours total',
        icon: 'clock'
      },
      {
        type: 'subject_expert',
        title: 'Subject Expert',
        description: 'Complete all quizzes in a subject',
        icon: 'graduation-cap'
      }
    ];

    // Get user's unlocked achievements
    const userId = req.user.userId;
    const unlockedResult = await query(
      'SELECT achievement_type FROM achievements WHERE user_id = $1',
      [userId]
    );
    
    const unlockedTypes = unlockedResult.rows.map(a => a.achievement_type);

    const achievementsWithStatus = achievements.map(a => ({
      ...a,
      unlocked: unlockedTypes.includes(a.type)
    }));

    res.json({
      success: true,
      data: achievementsWithStatus
    });
  } catch (error) {
    next(error);
  }
};

export const unlockAchievement = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { achievement_type, title, description, icon } = req.body;

    // Check if already unlocked
    const existingResult = await query(
      'SELECT * FROM achievements WHERE user_id = $1 AND achievement_type = $2',
      [userId, achievement_type]
    );

    if (existingResult.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Achievement already unlocked',
        error: 'ALREADY_UNLOCKED'
      });
    }

    const result = await query(
      `INSERT INTO achievements (user_id, achievement_type, title, description, icon)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [userId, achievement_type, title, description, icon]
    );

    res.status(201).json({
      success: true,
      message: 'Achievement unlocked!',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

export default {
  getMyAchievements,
  getAllAchievements,
  unlockAchievement
};
