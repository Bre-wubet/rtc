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

    // Get Socket.IO instance to broadcast presence update
    // This ensures all clients are notified even if socket is about to disconnect
    try {
      const { getSocketIO } = await import('../../core/socket/index.js');
      const io = getSocketIO();
      
      // Get user details for broadcasting
      const prisma = (await import('../../config/db.js')).default;
      const user = await prisma.user.findUnique({
        where: { id: req.userId },
        select: {
          id: true,
          username: true,
          avatarUrl: true,
          status: true,
          lastSeen: true,
        },
      });

      if (user && io) {
        // Import SocketEvents to use the correct event name
        const SocketEvents = (await import('../../core/socket/events.js')).default;
        
        // Broadcast to all users that this user is now offline
        io.emit(SocketEvents.PRESENCE_UPDATED, {
          userId: user.id,
          username: user.username,
          status: 'OFFLINE',
          isOnline: false,
          lastSeen: new Date(),
        });
      }
    } catch (socketError) {
      // Non-fatal: socket might not be initialized or user might not have active socket
      console.warn('Could not broadcast presence update on logout:', socketError.message);
    }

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
    // Get Socket.IO instance to verify active connections
    let io = null;
    try {
      const { getSocketIO } = await import('../../core/socket/index.js');
      io = getSocketIO();
    } catch (socketError) {
      // Non-fatal: socket might not be initialized
      console.warn('Could not get Socket.IO instance for contact filtering:', socketError.message);
    }

    const contacts = await authService.getOnlineContacts(req.userId, io);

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

