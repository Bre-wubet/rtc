/**
 * Presence Service
 * Manages user online/offline status and real-time updates
 */
import prisma from '../config/db.js';
import logger from '../utils/logger.js';

/**
 * Update user presence status
 * @param {string} userId - User ID
 * @param {boolean} isOnline - Online status
 */
export const updatePresence = async (userId, isOnline) => {
  try {
    // Update or create presence record
    await prisma.presence.upsert({
      where: { userId },
      update: {
        isOnline,
        lastActive: new Date(),
      },
      create: {
        userId,
        isOnline,
        lastActive: new Date(),
      },
    });

    // Also update user status
    const status = isOnline ? 'ONLINE' : 'OFFLINE';
    await prisma.user.update({
      where: { id: userId },
      data: {
        status,
        lastSeen: new Date(),
      },
    });

    logger.debug(`Presence updated: ${userId} -> ${isOnline ? 'ONLINE' : 'OFFLINE'}`);
  } catch (error) {
    logger.error('Error updating presence:', error);
    throw error;
  }
};

/**
 * Update user last seen timestamp
 * @param {string} userId - User ID
 */
export const updateLastSeen = async (userId) => {
  try {
    await prisma.user.update({
      where: { id: userId },
      data: { lastSeen: new Date() },
    });

    await prisma.presence.upsert({
      where: { userId },
      update: { lastActive: new Date() },
      create: {
        userId,
        isOnline: true,
        lastActive: new Date(),
      },
    });
  } catch (error) {
    logger.error('Error updating last seen:', error);
  }
};

/**
 * Set user as busy
 * @param {string} userId - User ID
 */
export const setBusy = async (userId) => {
  try {
    await prisma.user.update({
      where: { id: userId },
      data: { status: 'BUSY' },
    });

    logger.debug(`User set as busy: ${userId}`);
  } catch (error) {
    logger.error('Error setting user as busy:', error);
    throw error;
  }
};

/**
 * Set user as away
 * @param {string} userId - User ID
 */
export const setAway = async (userId) => {
  try {
    await prisma.user.update({
      where: { id: userId },
      data: { status: 'AWAY' },
    });

    logger.debug(`User set as away: ${userId}`);
  } catch (error) {
    logger.error('Error setting user as away:', error);
    throw error;
  }
};

/**
 * Get user presence
 * @param {string} userId - User ID
 * @returns {Object} Presence data
 */
export const getUserPresence = async (userId) => {
  try {
    const presence = await prisma.presence.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
            status: true,
          },
        },
      },
    });

    return presence;
  } catch (error) {
    logger.error('Error getting user presence:', error);
    throw error;
  }
};

/**
 * Get online users
 * @returns {Array} List of online users
 */
export const getOnlineUsers = async () => {
  try {
    const users = await prisma.user.findMany({
      where: { status: 'ONLINE' },
      select: {
        id: true,
        username: true,
        avatarUrl: true,
        status: true,
        lastSeen: true,
      },
      orderBy: { lastSeen: 'desc' },
    });

    return users;
  } catch (error) {
    logger.error('Error getting online users:', error);
    throw error;
  }
};

export default {
  updatePresence,
  updateLastSeen,
  setBusy,
  setAway,
  getUserPresence,
  getOnlineUsers,
};

