/**
 * Authentication Service
 * Handles user authentication logic
 */
import bcrypt from 'bcrypt';
import prisma from '../../config/db.js';
import { generateToken } from '../../utils/jwt.js';
import { generateSocketToken } from '../../utils/jwt.js';
import logger from '../../utils/logger.js';
import { updatePresence } from '../../services/presenceService.js';

const SALT_ROUNDS = 10;

/**
 * Register new user
 */
export const registerUser = async (userData) => {
  try {
    const { username, email, phoneNumber, password } = userData;

    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { username },
          ...(email ? [{ email }] : []),
          ...(phoneNumber ? [{ phoneNumber }] : []),
        ],
      },
    });

    if (existingUser) {
      throw new Error('User already exists');
    }

    // Hash password
    const passwordHash = password ? await bcrypt.hash(password, SALT_ROUNDS) : null;

    // Create user
    const user = await prisma.user.create({
      data: {
        username,
        email,
        phoneNumber,
        passwordHash,
        status: 'OFFLINE',
      },
      select: {
        id: true,
        username: true,
        email: true,
        phoneNumber: true,
        avatarUrl: true,
        status: true,
        createdAt: true,
      },
    });

    // Generate tokens
    const token = generateToken({ userId: user.id, username: user.username });
    const socketToken = generateSocketToken({ userId: user.id, username: user.username });

    logger.info(`User registered: ${username}`);

    return {
      user,
      token,
      socketToken,
    };
  } catch (error) {
    logger.error('Error registering user:', error);
    throw error;
  }
};

/**
 * Login user
 */
export const loginUser = async (credentials) => {
  try {
    const { username, password } = credentials;

    // Find user
    const user = await prisma.user.findUnique({
      where: { username },
    });

    if (!user) {
      throw new Error('Invalid credentials');
    }

    // Verify password
    if (user.passwordHash && password) {
      const isValid = await bcrypt.compare(password, user.passwordHash);
      
      if (!isValid) {
        throw new Error('Invalid credentials');
      }
    }

    // Update lastSeen and optimistically mark presence ONLINE
    await prisma.user.update({
      where: { id: user.id },
      data: { lastSeen: new Date() },
    });

    // Ensure presence reflects ONLINE on successful login (socket will also set this)
    try {
      await updatePresence(user.id, { isOnline: true, status: 'ONLINE' });
    } catch (e) {
      // Non-fatal: socket connection will correct presence shortly
      logger.warn?.('Failed to update presence on login, will rely on socket connect');
    }

    // Generate tokens
    const token = generateToken({ userId: user.id, username: user.username });
    const socketToken = generateSocketToken({ userId: user.id, username: user.username });

    logger.info(`User logged in: ${username}`);

    return {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        phoneNumber: user.phoneNumber,
        avatarUrl: user.avatarUrl,
        status: 'ONLINE',
      },
      token,
      socketToken,
    };
  } catch (error) {
    logger.error('Error logging in user:', error);
    throw error;
  }
};

/**
 * Get user by ID
 */
export const getUserById = async (userId) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        phoneNumber: true,
        avatarUrl: true,
        status: true,
        lastSeen: true,
        createdAt: true,
      },
    });

    return user;
  } catch (error) {
    logger.error('Error getting user:', error);
    throw error;
  }
};

/**
 * Update user profile
 */
export const updateUserProfile = async (userId, updates) => {
  try {
    const allowedUpdates = ['email', 'phoneNumber', 'avatarUrl'];
    const updatesToApply = {};

    for (const key of allowedUpdates) {
      if (updates[key] !== undefined) {
        updatesToApply[key] = updates[key];
      }
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: updatesToApply,
      select: {
        id: true,
        username: true,
        email: true,
        phoneNumber: true,
        avatarUrl: true,
        status: true,
      },
    });

    logger.info(`User profile updated: ${userId}`);

    return user;
  } catch (error) {
    logger.error('Error updating user profile:', error);
    throw error;
  }
};

/**
 * Change user password
 */
export const changePassword = async (userId, oldPassword, newPassword) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Verify old password
    if (user.passwordHash) {
      const isValid = await bcrypt.compare(oldPassword, user.passwordHash);
      if (!isValid) {
        throw new Error('Invalid old password');
      }
    }

    // Hash new password
    const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);

    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    logger.info(`Password changed for user: ${userId}`);

    return true;
  } catch (error) {
    logger.error('Error changing password:', error);
    throw error;
  }
};

/**
 * Search users
 */
export const searchUsers = async (query, options = {}) => {
  try {
    const { limit = 20, excludeUserId } = options;

    const where = {};

    // If query is provided and not empty, filter by username or email
    if (query && query.trim()) {
      where.OR = [
        { username: { contains: query, mode: 'insensitive' } },
        { email: { contains: query, mode: 'insensitive' } },
      ];
    }

    // Exclude specific user if provided
    if (excludeUserId) {
      where.id = { not: excludeUserId };
    }

    const users = await prisma.user.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      select: {
        id: true,
        username: true,
        email: true,
        phoneNumber: true,
        avatarUrl: true,
        status: true,
        lastSeen: true,
      },
      take: limit,
      orderBy: { username: 'asc' },
    });

    return users;
  } catch (error) {
    logger.error('Error searching users:', error);
    throw error;
  }
};

/**
 * Get user's online contacts
 * @param {string} userId - Current user ID
 * @param {Object} io - Optional Socket.IO instance to verify active connections
 */
export const getOnlineContacts = async (userId, io = null) => {
  try {
    // Get all users the current user has interacted with
    const rooms = await prisma.room.findMany({
      where: {
        participants: {
          some: { userId },
        },
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                email: true,
                avatarUrl: true,
                status: true,
                lastSeen: true,
              },
            },
          },
        },
      },
    });

    // Extract unique user IDs from all rooms
    const contactIds = new Set();
    rooms.forEach((room) => {
      room.participants.forEach((participant) => {
        if (participant.userId !== userId) {
          contactIds.add(participant.userId);
        }
      });
    });

    // If user has no contacts from rooms, return empty array
    if (contactIds.size === 0) {
      return [];
    }

    // Get all contacts first, then filter to only online ones
    const contacts = await prisma.user.findMany({
      where: {
        id: { in: Array.from(contactIds) },
      },
      select: {
        id: true,
        username: true,
        email: true,
        avatarUrl: true,
        lastSeen: true,
        presences: {
          select: { isOnline: true, status: true, statusMessage: true, lastActive: true },
          take: 1,
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    // Helper to check if user has active socket connection
    const hasActiveSocketConnection = (userId) => {
      if (!io || !userId) return false;
      try {
        const userRoom = `user:${userId}`;
        const room = io.sockets.adapter.rooms.get(userRoom);
        return room && room.size > 0;
      } catch (error) {
        logger.error('Error checking socket connection:', error);
        return false;
      }
    };

            // Map to a flatter shape and filter to only online contacts
            const normalized = contacts
              .map((u) => {
                const presence = Array.isArray(u.presences) && u.presences.length ? u.presences[0] : null;
                const isOnline = presence?.isOnline === true;
                const hasActiveConnection = hasActiveSocketConnection(u.id);
                
                // User is only truly online if they have both database status AND active socket connection
                const trulyOnline = isOnline && (io ? hasActiveConnection : true);
                
                return {
                  id: u.id,
                  username: u.username,
                  email: u.email,
                  avatarUrl: u.avatarUrl,
                  status: presence?.status || (isOnline ? 'ONLINE' : 'OFFLINE'),
                  lastSeen: u.lastSeen || presence?.lastActive,
                  statusMessage: presence?.statusMessage || null,
                  isOnline: trulyOnline,
                };
              })
              .filter((c) => c.isOnline === true); // Only return contacts with active connections
              
            // Sort by username for consistent ordering
            normalized.sort((a, b) => (a.username || '').localeCompare(b.username || ''));

            return normalized;
  } catch (error) {
    logger.error('Error getting online contacts:', error);
    throw error;
  }
};

export default {
  registerUser,
  loginUser,
  getUserById,
  updateUserProfile,
  changePassword,
  searchUsers,
  getOnlineContacts,
};

