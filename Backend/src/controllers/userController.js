import User from '../models/User.js';
import { query } from '../config/database.js';
import logger from '../utils/logger.js';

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

export const getUserById = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        error: 'USER_NOT_FOUND'
      });
    }

    // Get profile and preferences
    const profile = await User.getProfile(id);
    const preferences = await User.getPreferences(id);

    res.json({
      success: true,
      data: {
        ...user,
        profile,
        preferences
      }
    });
  } catch (error) {
    next(error);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, phone, bio, status, role } = req.body;
    
    // Check if user exists
    const existingUser = await User.findById(id);
    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        error: 'USER_NOT_FOUND'
      });
    }

    // Build update object
    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (phone !== undefined) updateData.phone = phone;
    if (bio !== undefined) updateData.bio = bio;
    
    // Only admin can update status and role
    if (req.user.role === 'admin') {
      if (status !== undefined) updateData.status = status;
      if (role !== undefined) updateData.role = role;
    }

    const updatedUser = await User.update(id, updateData);

    // Log admin action
    if (req.user.role === 'admin' && req.user.userId !== id) {
      await query(
        `INSERT INTO admin_logs (admin_id, action, target_type, target_id, details) 
         VALUES ($1, $2, $3, $4, $5)`,
        [req.user.userId, 'UPDATE_USER', 'user', id, JSON.stringify(updateData)]
      );
    }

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
    
    // Check if user exists
    const existingUser = await User.findById(id);
    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        error: 'USER_NOT_FOUND'
      });
    }

    // Prevent deleting self
    if (req.user.userId === id) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete your own account',
        error: 'CANNOT_DELETE_SELF'
      });
    }

    await User.delete(id);

    // Log admin action
    await query(
      `INSERT INTO admin_logs (admin_id, action, target_type, target_id, details) 
       VALUES ($1, $2, $3, $4, $5)`,
      [req.user.userId, 'DELETE_USER', 'user', id, JSON.stringify({ email: existingUser.email })]
    );

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const updateUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    if (!['active', 'inactive', 'suspended'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status value',
        error: 'INVALID_STATUS'
      });
    }

    const updatedUser = await User.update(id, { status });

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
      [req.user.userId, 'UPDATE_USER_STATUS', 'user', id, JSON.stringify({ status })]
    );

    res.json({
      success: true,
      message: 'User status updated successfully',
      data: updatedUser
    });
  } catch (error) {
    next(error);
  }
};

export const getUserStats = async (req, res, next) => {
  try {
    const stats = await User.getStats();

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    next(error);
  }
};

export default {
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  updateUserStatus,
  getUserStats
};
