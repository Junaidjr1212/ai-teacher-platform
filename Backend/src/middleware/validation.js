import Joi from 'joi';
import logger from '../utils/logger.js';

export const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: false });
    
    if (error) {
      const errorMessages = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      logger.debug('Validation failed:', errorMessages);

      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        error: 'VALIDATION_ERROR',
        details: errorMessages
      });
    }

    next();
  };
};

export const validateParams = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.params, { abortEarly: false });
    
    if (error) {
      const errorMessages = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      return res.status(400).json({
        success: false,
        message: 'Invalid parameters',
        error: 'VALIDATION_ERROR',
        details: errorMessages
      });
    }

    next();
  };
};

export const validateQuery = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.query, { abortEarly: false });
    
    if (error) {
      const errorMessages = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      return res.status(400).json({
        success: false,
        message: 'Invalid query parameters',
        error: 'VALIDATION_ERROR',
        details: errorMessages
      });
    }

    next();
  };
};

// Common validation schemas
export const schemas = {
  // Auth schemas
  register: Joi.object({
    email: Joi.string().email().required().messages({
      'string.email': 'Please provide a valid email address',
      'any.required': 'Email is required'
    }),
    password: Joi.string().min(6).required().messages({
      'string.min': 'Password must be at least 6 characters long',
      'any.required': 'Password is required'
    }),
    name: Joi.string().min(2).max(100).required().messages({
      'string.min': 'Name must be at least 2 characters long',
      'string.max': 'Name cannot exceed 100 characters',
      'any.required': 'Name is required'
    }),
    role: Joi.string().valid('student', 'teacher').default('student')
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  }),

  // User schemas
  updateProfile: Joi.object({
    name: Joi.string().min(2).max(100).optional(),
    phone: Joi.string().max(20).optional().allow(''),
    bio: Joi.string().max(500).optional().allow('')
  }),

  // Settings schemas
  updateSettings: Joi.object({
    education_level: Joi.string().valid('school', 'college').optional(),
    school_name: Joi.string().max(255).optional().allow(''),
    college_name: Joi.string().max(255).optional().allow(''),
    course: Joi.string().max(255).optional().allow(''),
    year: Joi.string().max(50).optional().allow(''),
    subjects: Joi.array().items(Joi.string()).optional(),
    difficulty: Joi.string().valid('easy', 'medium', 'hard').optional(),
    learning_style: Joi.string().valid('visual', 'audio', 'practical').optional(),
    study_time: Joi.string().valid('morning', 'night').optional(),
    study_goal: Joi.number().integer().min(1).max(24).optional(),
    exam_date: Joi.date().optional(),
    theme: Joi.string().valid('orange', 'blue', 'neon').optional(),
    font_size: Joi.string().valid('small', 'medium', 'large').optional()
  }),

  updatePreferences: Joi.object({
    ai_assistant: Joi.boolean().optional(),
    weak_detection: Joi.boolean().optional(),
    chat_tone: Joi.string().valid('friendly', 'teacher', 'professional').optional(),
    voice_assistant: Joi.boolean().optional(),
    dark_mode: Joi.boolean().optional(),
    notifications: Joi.boolean().optional(),
    focus_mode: Joi.boolean().optional()
  }),

  // Quiz schemas
  createQuiz: Joi.object({
    title: Joi.string().min(3).max(255).required(),
    topic: Joi.string().max(255).optional(),
    difficulty: Joi.string().valid('easy', 'medium', 'hard').default('medium'),
    is_public: Joi.boolean().default(true),
    time_limit: Joi.number().integer().min(1).optional()
  }),

  submitQuizAttempt: Joi.object({
    answers: Joi.array().items(
      Joi.object({
        questionId: Joi.string().uuid().required(),
        answer: Joi.number().integer().min(0).required()
      })
    ).required(),
    time_taken: Joi.number().integer().min(0).optional()
  }),

  // Study plan schemas
  createStudyPlan: Joi.object({
    title: Joi.string().min(3).max(255).required(),
    monthly_goals: Joi.array().items(Joi.string()).optional(),
    weekly_focus: Joi.string().max(500).optional(),
    schedule_data: Joi.object().optional()
  }),

  createTask: Joi.object({
    text: Joi.string().min(1).max(500).required()
  }),

  updateTask: Joi.object({
    done: Joi.boolean().required()
  }),

  // Notes schemas
  createNote: Joi.object({
    subject_id: Joi.string().uuid().optional(),
    title: Joi.string().min(3).max(255).required(),
    content: Joi.string().optional(),
    note_type: Joi.string().valid('pdf', 'ai', 'video', 'revision').default('pdf')
  }),

  // Chat schemas
  sendMessage: Joi.object({
    message: Joi.string().min(1).max(2000).required(),
    session_type: Joi.string().valid('chat', 'voice', 'video').default('chat')
  }),

  // UUID param schema
  uuidParam: Joi.object({
    id: Joi.string().uuid().required()
  })
};

export default { validate, validateParams, validateQuery, schemas };
