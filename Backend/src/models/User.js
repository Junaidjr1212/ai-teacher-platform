import bcrypt from 'bcryptjs';
import { query, transaction } from '../config/database.js';
import logger from '../utils/logger.js';

const SALT_ROUNDS = 12;

class User {
  static async findByEmail(email) {
    try {
      const result = await query(
        'SELECT * FROM users WHERE email = $1',
        [email.toLowerCase()]
      );
      return result.rows[0] || null;
    } catch (error) {
      logger.error('Error finding user by email:', error);
      throw error;
    }
  }

  static async findById(id) {
    try {
      const result = await query(
        `SELECT u.id, u.email, u.name, u.phone, u.bio, u.role, u.status, 
                u.email_verified, u.last_login_at, u.created_at, u.updated_at
         FROM users u 
         WHERE u.id = $1`,
        [id]
      );
      return result.rows[0] || null;
    } catch (error) {
      logger.error('Error finding user by id:', error);
      throw error;
    }
  }

  static async create(userData) {
    const { email, password, name, role = 'student', phone = null, bio = null } = userData;
    
    try {
      const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
      
      return await transaction(async (client) => {
        // Create user
        const userResult = await client.query(
          `INSERT INTO users (email, password_hash, name, role, phone, bio) 
           VALUES ($1, $2, $3, $4, $5, $6) 
           RETURNING id, email, name, role, status, created_at`,
          [email.toLowerCase(), hashedPassword, name, role, phone, bio]
        );
        
        const user = userResult.rows[0];
        
        // Create default profile
        await client.query(
          `INSERT INTO user_profiles (user_id) VALUES ($1)`,
          [user.id]
        );
        
        // Create default preferences
        await client.query(
          `INSERT INTO user_preferences (user_id) VALUES ($1)`,
          [user.id]
        );
        
        return user;
      });
    } catch (error) {
      logger.error('Error creating user:', error);
      throw error;
    }
  }

  static async update(id, updateData) {
    const allowedFields = ['name', 'phone', 'bio', 'status'];
    const updates = [];
    const values = [];
    let paramCount = 1;

    for (const [key, value] of Object.entries(updateData)) {
      if (allowedFields.includes(key)) {
        updates.push(`${key} = $${paramCount}`);
        values.push(value);
        paramCount++;
      }
    }

    if (updates.length === 0) {
      return null;
    }

    values.push(id);

    try {
      const result = await query(
        `UPDATE users SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP 
         WHERE id = $${paramCount} 
         RETURNING id, email, name, phone, bio, role, status, updated_at`,
        values
      );
      return result.rows[0] || null;
    } catch (error) {
      logger.error('Error updating user:', error);
      throw error;
    }
  }

  static async updatePassword(id, newPassword) {
    try {
      const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);
      const result = await query(
        'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING id',
        [hashedPassword, id]
      );
      return result.rows[0] || null;
    } catch (error) {
      logger.error('Error updating password:', error);
      throw error;
    }
  }

  static async updateLastLogin(id) {
    try {
      await query(
        'UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = $1',
        [id]
      );
    } catch (error) {
      logger.error('Error updating last login:', error);
      throw error;
    }
  }

  static async verifyPassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }

  static async delete(id) {
    try {
      const result = await query(
        'DELETE FROM users WHERE id = $1 RETURNING id',
        [id]
      );
      return result.rows[0] || null;
    } catch (error) {
      logger.error('Error deleting user:', error);
      throw error;
    }
  }

  static async getAll(options = {}) {
    const { page = 1, limit = 10, role, status, search } = options;
    const offset = (page - 1) * limit;
    
    let whereClause = '';
    const params = [];
    let paramCount = 1;

    if (role) {
      whereClause += ` AND role = $${paramCount}`;
      params.push(role);
      paramCount++;
    }

    if (status) {
      whereClause += ` AND status = $${paramCount}`;
      params.push(status);
      paramCount++;
    }

    if (search) {
      whereClause += ` AND (name ILIKE $${paramCount} OR email ILIKE $${paramCount})`;
      params.push(`%${search}%`);
      paramCount++;
    }

    params.push(limit, offset);

    try {
      const usersResult = await query(
        `SELECT id, email, name, phone, role, status, last_login_at, created_at 
         FROM users 
         WHERE 1=1 ${whereClause}
         ORDER BY created_at DESC 
         LIMIT $${paramCount} OFFSET $${paramCount + 1}`,
        params
      );

      const countResult = await query(
        `SELECT COUNT(*) FROM users WHERE 1=1 ${whereClause.replace(/\$\d+/g, (match) => {
          const num = parseInt(match.substring(1));
          return num <= params.length - 2 ? match : '';
        })}`,
        params.slice(0, -2)
      );

      return {
        users: usersResult.rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: parseInt(countResult.rows[0].count),
          totalPages: Math.ceil(countResult.rows[0].count / limit)
        }
      };
    } catch (error) {
      logger.error('Error getting all users:', error);
      throw error;
    }
  }

  static async getStats() {
    try {
      const result = await query(`
        SELECT 
          COUNT(*) as total_users,
          COUNT(*) FILTER (WHERE status = 'active') as active_users,
          COUNT(*) FILTER (WHERE status = 'inactive') as inactive_users,
          COUNT(*) FILTER (WHERE role = 'student') as students,
          COUNT(*) FILTER (WHERE role = 'teacher') as teachers,
          COUNT(*) FILTER (WHERE role = 'admin') as admins,
          COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '30 days') as new_this_month
        FROM users
      `);
      return result.rows[0];
    } catch (error) {
      logger.error('Error getting user stats:', error);
      throw error;
    }
  }

  static async getProfile(userId) {
    try {
      const result = await query(
        `SELECT * FROM user_profiles WHERE user_id = $1`,
        [userId]
      );
      return result.rows[0] || null;
    } catch (error) {
      logger.error('Error getting user profile:', error);
      throw error;
    }
  }

  static async updateProfile(userId, profileData) {
    const allowedFields = [
      'education_level', 'school_name', 'college_name', 'course', 'year',
      'subjects', 'difficulty', 'learning_style', 'study_time', 'study_goal',
      'exam_date', 'theme', 'font_size'
    ];
    
    const updates = [];
    const values = [];
    let paramCount = 1;

    for (const [key, value] of Object.entries(profileData)) {
      if (allowedFields.includes(key)) {
        updates.push(`${key} = $${paramCount}`);
        values.push(value);
        paramCount++;
      }
    }

    if (updates.length === 0) {
      return null;
    }

    values.push(userId);

    try {
      const result = await query(
        `UPDATE user_profiles SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP 
         WHERE user_id = $${paramCount} 
         RETURNING *`,
        values
      );
      return result.rows[0] || null;
    } catch (error) {
      logger.error('Error updating user profile:', error);
      throw error;
    }
  }

  static async getPreferences(userId) {
    try {
      const result = await query(
        `SELECT * FROM user_preferences WHERE user_id = $1`,
        [userId]
      );
      return result.rows[0] || null;
    } catch (error) {
      logger.error('Error getting user preferences:', error);
      throw error;
    }
  }

  static async updatePreferences(userId, preferencesData) {
    const allowedFields = [
      'ai_assistant', 'weak_detection', 'chat_tone', 'voice_assistant',
      'dark_mode', 'notifications', 'focus_mode'
    ];
    
    const updates = [];
    const values = [];
    let paramCount = 1;

    for (const [key, value] of Object.entries(preferencesData)) {
      if (allowedFields.includes(key)) {
        updates.push(`${key} = $${paramCount}`);
        values.push(value);
        paramCount++;
      }
    }

    if (updates.length === 0) {
      return null;
    }

    values.push(userId);

    try {
      const result = await query(
        `UPDATE user_preferences SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP 
         WHERE user_id = $${paramCount} 
         RETURNING *`,
        values
      );
      return result.rows[0] || null;
    } catch (error) {
      logger.error('Error updating user preferences:', error);
      throw error;
    }
  }
}

export default User;
