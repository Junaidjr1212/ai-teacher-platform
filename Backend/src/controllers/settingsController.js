import User from '../models/User.js';
import { query } from '../config/database.js';
import logger from '../utils/logger.js';

export const getSettings = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const profile = await User.getProfile(userId);
    const preferences = await User.getPreferences(userId);

    res.json({
      success: true,
      data: {
        profile,
        preferences
      }
    });
  } catch (error) {
    next(error);
  }
};

export const updateSettings = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const profileData = { ...req.body };

    const updatedProfile = await User.updateProfile(userId, profileData);

    if (!updatedProfile) {
      return res.status(400).json({
        success: false,
        message: 'Failed to update settings',
        error: 'UPDATE_FAILED'
      });
    }

    res.json({
      success: true,
      message: 'Settings updated successfully',
      data: updatedProfile
    });
  } catch (error) {
    next(error);
  }
};

export const getProfile = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const user = await User.findById(userId);
    const profile = await User.getProfile(userId);

    res.json({
      success: true,
      data: {
        ...user,
        ...profile
      }
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { name, phone, bio, education_level, school_name, college_name, course, year } = req.body;

    // Update user basic info
    await User.update(userId, { name, phone, bio });

    // Update profile
    const profileData = {
      education_level,
      school_name,
      college_name,
      course,
      year
    };

    const updatedProfile = await User.updateProfile(userId, profileData);

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: updatedProfile
    });
  } catch (error) {
    next(error);
  }
};

export const updatePreferences = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const preferencesData = req.body;

    const updatedPreferences = await User.updatePreferences(userId, preferencesData);

    if (!updatedPreferences) {
      return res.status(400).json({
        success: false,
        message: 'Failed to update preferences',
        error: 'UPDATE_FAILED'
      });
    }

    res.json({
      success: true,
      message: 'Preferences updated successfully',
      data: updatedPreferences
    });
  } catch (error) {
    next(error);
  }
};

export const updateSubjects = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { subjects } = req.body;

    if (!Array.isArray(subjects)) {
      return res.status(400).json({
        success: false,
        message: 'Subjects must be an array',
        error: 'INVALID_SUBJECTS'
      });
    }

    const updatedProfile = await User.updateProfile(userId, { subjects });

    res.json({
      success: true,
      message: 'Subjects updated successfully',
      data: updatedProfile
    });
  } catch (error) {
    next(error);
  }
};

export const getSubjects = async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM subjects ORDER BY name');

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    next(error);
  }
};

export default {
  getSettings,
  updateSettings,
  getProfile,
  updateProfile,
  updatePreferences,
  updateSubjects,
  getSubjects
};
