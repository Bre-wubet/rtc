/**
 * Authentication Service
 * Handles user authentication logic
 */
import bcrypt from 'bcrypt';
import prisma from '../../config/db.js';
import { generateToken } from '../../utils/jwt.js';
import { generateSocketToken } from '../../utils/jwt.js';
import logger from '../../utils/logger.js';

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

    // Update user status
    await prisma.user.update({
      where: { id: user.id },
      data: {
        status: 'ONLINE',
        lastSeen: new Date(),
      },
    });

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

export default {
  registerUser,
  loginUser,
  getUserById,
  updateUserProfile,
};

