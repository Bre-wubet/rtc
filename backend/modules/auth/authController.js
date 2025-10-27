/**
 * Authentication Controller
 * REST API handlers for authentication
 */
import authService from './authService.js';
import { sendSuccess, sendError } from '../../utils/response.js';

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

export default {
  register,
  login,
  getMe,
  updateProfile,
};

