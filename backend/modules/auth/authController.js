/**
 * Authentication Controller
 * REST API handlers for authentication
 */
import authService from './authService.js';
import { sendSuccess, sendError } from '../../utils/response.js';
import { updatePresence } from '../../services/presenceService.js';

/**
 * Register endpoint
 */
export const register = async (req, res) => {
  try {
    const { username, email, phoneNumber, password } = req.body;

    if (!username || !password) {
      return sendError(res, 'Username and password are required', 400);
    }

    const result = await authService.registerUser({
      username,
      email,
      phoneNumber,
      password,
    });

    return sendSuccess(res, result, 'User registered successfully', 201);
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Login endpoint
 */
export const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return sendError(res, 'Username and password are required', 400);
    }

    const result = await authService.loginUser({ username, password });

    return sendSuccess(res, result, 'Logged in successfully');
  } catch (error) {
    return sendError(res, error.message, 401);
  }
};

/**
 * Logout endpoint
 */
export const logout = async (req, res) => {
  try {
    // Mark user offline immediately; socket disconnect also handles this, but this is a safety net
    await updatePresence(req.userId, { isOnline: false, status: 'OFFLINE', lastActive: new Date() });

    return sendSuccess(res, null, 'Logged out successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Get current user
 */
export const getMe = async (req, res) => {
  try {
    const user = await authService.getUserById(req.userId);

    return sendSuccess(res, user, 'User retrieved successfully');
  } catch (error) {
    return sendError(res, error.message, 404);
  }
};

/**
 * Update profile
 */
export const updateProfile = async (req, res) => {
  try {
    const updates = req.body;
    const user = await authService.updateUserProfile(req.userId, updates);

    return sendSuccess(res, user, 'Profile updated successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Change password
 */
export const changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      return sendError(res, 'Old password and new password are required', 400);
    }

    if (newPassword.length < 6) {
      return sendError(res, 'New password must be at least 6 characters', 400);
    }

    await authService.changePassword(req.userId, oldPassword, newPassword);

    return sendSuccess(res, null, 'Password changed successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Search users
 */
export const searchUsers = async (req, res) => {
  try {
    const { q = '' } = req.query;

    const users = await authService.searchUsers(q, {
      limit: parseInt(req.query.limit) || 20,
      excludeUserId: req.userId,
    });

    return sendSuccess(res, users, 'Users found successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Get online contacts
 */
export const getOnlineContacts = async (req, res) => {
  try {
    const contacts = await authService.getOnlineContacts(req.userId);

    return sendSuccess(res, contacts, 'Online contacts retrieved successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Upload avatar
 */
export const uploadAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return sendError(res, 'No file uploaded', 400);
    }

    // Get file URL
    const baseUrl = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;
    const avatarUrl = `${baseUrl}/uploads/avatars/${req.file.filename}`;

    // Update user avatar
    const user = await authService.updateUserProfile(req.userId, {
      avatarUrl,
    });

    return sendSuccess(res, { avatarUrl, user }, 'Avatar uploaded successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

export default {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  changePassword,
  searchUsers,
  getOnlineContacts,
  uploadAvatar,
};

