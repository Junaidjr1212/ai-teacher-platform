import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import pool, { query } from '../../config/database.js';
import logger from '../../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SALT_ROUNDS = 12;

const seedData = async () => {
  try {
    logger.info('Starting database seeding...');

    // Create default admin user
    const adminPassword = await bcrypt.hash('admin123', SALT_ROUNDS);
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@cortex.com';

    try {
      const adminResult = await query(
        `INSERT INTO users (email, password_hash, name, role, status, email_verified)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (email) DO NOTHING
         RETURNING id`,
        [adminEmail, adminPassword, 'Admin User', 'admin', 'active', true]
      );

      if (adminResult.rows.length > 0) {
        const adminId = adminResult.rows[0].id;
        
        // Create admin profile and preferences
        await query(
          `INSERT INTO user_profiles (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
          [adminId]
        );
        await query(
          `INSERT INTO user_preferences (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
          [adminId]
        );
        
        logger.info(`Admin user created: ${adminEmail}`);
      } else {
        logger.info('Admin user already exists');
      }
    } catch (error) {
      logger.error('Error creating admin user:', error);
    }

    // Seed subjects
    const subjects = [
      { name: 'C Programming', description: 'C programming language fundamentals, pointers, and memory management', category: 'Programming' },
      { name: 'Data Structures', description: 'Arrays, linked lists, stacks, queues, trees, graphs, and sorting algorithms', category: 'Programming' },
      { name: 'DBMS', description: 'Database Management Systems - SQL, normalization, transactions, and indexing', category: 'Technology' },
      { name: 'Operating Systems', description: 'OS concepts - process management, memory management, file systems, and scheduling', category: 'Technology' },
      { name: 'Computer Networks', description: 'Network models, protocols, TCP/IP, routing, and network security', category: 'Technology' },
      { name: 'Java Programming', description: 'Java OOP, collections, multithreading, JDBC, and servlets', category: 'Programming' },
      { name: 'Python Programming', description: 'Python programming, data analysis, libraries, and scripting', category: 'Programming' },
      { name: 'Web Technology', description: 'HTML, CSS, JavaScript, React, Node.js, and web development frameworks', category: 'Technology' },
      { name: 'Software Engineering', description: 'SDLC, agile methodology, UML, testing, and project management', category: 'Technology' },
      { name: 'Mathematics', description: 'Discrete mathematics, linear algebra, probability, and statistics for BCA', category: 'Science' }
    ];

    for (const subject of subjects) {
      try {
        await query(
          `INSERT INTO subjects (name, description, category)
           VALUES ($1, $2, $3)
           ON CONFLICT (name) DO NOTHING`,
          [subject.name, subject.description, subject.category]
        );
      } catch (error) {
        // Subject might already exist, continue
        logger.debug(`Subject ${subject.name} skipped:`, error.message);
      }
    }
    logger.info('Subjects seeded');

    // Seed subscription plans
    const plans = [
      {
        name: 'Basic',
        price: 199,
        description: 'For beginners',
        features: [
          'Access to basic courses',
          'Limited AI doubt solving',
          'Daily quizzes',
          'Basic progress tracking'
        ],
        duration_days: 30
      },
      {
        name: 'Pro',
        price: 499,
        description: 'Most Popular',
        features: [
          'All courses access',
          'Unlimited AI doubt solving',
          'Mock tests + PYQs',
          'Advanced analytics dashboard',
          'Study planner + reminders'
        ],
        duration_days: 30
      },
      {
        name: 'Enterprise',
        price: 999,
        description: 'For serious learners',
        features: [
          'Everything in Pro',
          '1-on-1 AI mentoring',
          'Live AI classes',
          'Priority support',
          'Custom learning roadmap'
        ],
        duration_days: 30
      }
    ];

    for (const plan of plans) {
      try {
        await query(
          `INSERT INTO subscription_plans (name, price, description, features, duration_days)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (name) DO NOTHING`,
          [plan.name, plan.price, plan.description, plan.features, plan.duration_days]
        );
      } catch (error) {
        logger.error(`Error seeding plan ${plan.name}:`, error);
      }
    }
    logger.info('Subscription plans seeded');

    // Seed sample quizzes
    const sampleQuizzes = [
      {
        title: 'Computer Science Basics',
        topic: 'Computer Science',
        difficulty: 'easy',
        is_public: true,
        questions: [
          {
            question_text: 'What does CPU stand for?',
            options: ['Central Processing Unit', 'Computer Personal Unit', 'Central Performance Unit', 'Control Processing Unit'],
            correct_answer: 0,
            explanation: 'CPU stands for Central Processing Unit, the brain of the computer.'
          },
          {
            question_text: 'Which language is used for web development?',
            options: ['Python', 'JavaScript', 'C++', 'Java'],
            correct_answer: 1,
            explanation: 'JavaScript is the primary language for web development.'
          },
          {
            question_text: 'What is HTML used for?',
            options: ['Database', 'Structure of web pages', 'Operating system', 'Networking'],
            correct_answer: 1,
            explanation: 'HTML (HyperText Markup Language) is used to structure web pages.'
          }
        ]
      },
      {
        title: 'Programming Fundamentals',
        topic: 'Computer Science',
        difficulty: 'medium',
        is_public: true,
        questions: [
          {
            question_text: 'Which data structure uses FIFO?',
            options: ['Stack', 'Queue', 'Tree', 'Graph'],
            correct_answer: 1,
            explanation: 'Queue uses First In First Out (FIFO) principle.'
          },
          {
            question_text: 'Which complexity is fastest?',
            options: ['O(n)', 'O(log n)', 'O(n²)', 'O(1)'],
            correct_answer: 3,
            explanation: 'O(1) constant time is the fastest complexity.'
          },
          {
            question_text: 'What does API stand for?',
            options: ['Application Programming Interface', 'Application Process Interface', 'Advanced Programming Interface', 'Application Performance Integration'],
            correct_answer: 0,
            explanation: 'API stands for Application Programming Interface.'
          }
        ]
      }
    ];

    // Get admin user ID for creating quizzes
    const adminResult = await query('SELECT id FROM users WHERE role = $1 LIMIT 1', ['admin']);
    const adminId = adminResult.rows[0]?.id;

    if (adminId) {
      for (const quiz of sampleQuizzes) {
        try {
          const quizResult = await query(
            `INSERT INTO quizzes (title, topic, difficulty, created_by, is_public)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id`,
            [quiz.title, quiz.topic, quiz.difficulty, adminId, quiz.is_public]
          );

          const quizId = quizResult.rows[0].id;

          for (const question of quiz.questions) {
            await query(
              `INSERT INTO questions (quiz_id, question_text, options, correct_answer, explanation)
               VALUES ($1, $2, $3, $4, $5)`,
              [quizId, question.question_text, question.options, question.correct_answer, question.explanation]
            );
          }
        } catch (error) {
          logger.error(`Error seeding quiz ${quiz.title}:`, error);
        }
      }
      logger.info('Sample quizzes seeded');
    }

    // Seed system settings
    const settings = [
      { key: 'site_name', value: 'CortexClass AI' },
      { key: 'site_description', value: 'AI-powered learning platform' },
      { key: 'maintenance_mode', value: 'false' },
      { key: 'registration_enabled', value: 'true' }
    ];

    for (const setting of settings) {
      try {
        await query(
          `INSERT INTO system_settings (setting_key, setting_value)
           VALUES ($1, $2)
           ON CONFLICT (setting_key) DO NOTHING`,
          [setting.key, setting.value]
        );
      } catch (error) {
        logger.error(`Error seeding setting ${setting.key}:`, error);
      }
    }
    logger.info('System settings seeded');

    logger.info('Database seeding completed successfully');
  } catch (error) {
    logger.error('Seeding failed:', error);
    throw error;
  } finally {
    await pool.end();
  }
};

seedData().catch(console.error);
