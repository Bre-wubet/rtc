/**
 * Presence Service
 * Manages user online/offline status and real-time updates
 */
import prisma from '../config/db.js';
import logger from '../utils/logger.js';

/**
 * Update user presence status
 * @param {string} userId - User ID
 * @param {Object} presenceData - Presence data
 * @param {boolean} presenceData.isOnline - Online status
 * @param {string} presenceData.status - Presence status (ONLINE, OFFLINE, AWAY, BUSY, IN_CALL, IDLE, DO_NOT_DISTURB)
 * @param {string} presenceData.statusMessage - Custom status message
 * @param {string} presenceData.device - Device information
 * @param {string} presenceData.location - Location information
 */
export const updatePresence = async (userId, presenceData) => {
  try {
    const { isOnline = true, status, statusMessage, device, location } = presenceData;
    
    // Default status based on isOnline if not provided
    const presenceStatus = status || (isOnline ? 'ONLINE' : 'OFFLINE');
    
    // Update or create presence record
    await prisma.presence.upsert({
      where: { userId },
      update: {
        isOnline,
        status: presenceStatus,
        statusMessage,
        device,
        location,
        lastActive: new Date(),
      },
      create: {
        userId,
        isOnline,
        status: presenceStatus,
        statusMessage,
        device,
        location,
        lastActive: new Date(),
      },
    });

    // Also update user status
    await prisma.user.update({
      where: { id: userId },
      data: {
        status: presenceStatus,
        lastSeen: new Date(),
      },
    });

    logger.debug(`Presence updated: ${userId} -> ${presenceStatus}`);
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
 * Set user status
 * @param {string} userId - User ID
 * @param {string} status - Status (ONLINE, OFFLINE, AWAY, BUSY, IN_CALL, IDLE, DO_NOT_DISTURB)
 * @param {string} statusMessage - Optional status message
 */
export const setUserStatus = async (userId, status, statusMessage = null) => {
  try {
    // Validate status
    const validStatuses = ['ONLINE', 'OFFLINE', 'AWAY', 'BUSY', 'IN_CALL', 'IDLE', 'DO_NOT_DISTURB'];
    if (!validStatuses.includes(status)) {
      throw new Error(`Invalid status: ${status}`);
    }
    
    // Update user status
    await prisma.user.update({
      where: { id: userId },
      data: { status },
    });
    
    // Update presence record
    await prisma.presence.upsert({
      where: { userId },
      update: {
        status,
        statusMessage,
        lastActive: new Date(),
        isOnline: status !== 'OFFLINE',
      },
      create: {
        userId,
        status,
        statusMessage,
        lastActive: new Date(),
        isOnline: status !== 'OFFLINE',
      },
    });

    logger.debug(`User status updated: ${userId} -> ${status}`);
  } catch (error) {
    logger.error(`Error setting user status to ${status}:`, error);
    throw error;
  }
};

/**
 * Set user as busy
 * @param {string} userId - User ID
 * @param {string} statusMessage - Optional status message
 */
export const setBusy = async (userId, statusMessage = null) => {
  return setUserStatus(userId, 'BUSY', statusMessage);
};

/**
 * Set user as away
 * @param {string} userId - User ID
 * @param {string} statusMessage - Optional status message
 */
export const setAway = async (userId, statusMessage = null) => {
  return setUserStatus(userId, 'AWAY', statusMessage);
};

/**
 * Set user as in call
 * @param {string} userId - User ID
 */
export const setInCall = async (userId) => {
  return setUserStatus(userId, 'IN_CALL', 'In a call');
};

/**
 * Set user as idle
 * @param {string} userId - User ID
 */
export const setIdle = async (userId) => {
  return setUserStatus(userId, 'IDLE');
};

/**
 * Set do not disturb
 * @param {string} userId - User ID
 * @param {string} statusMessage - Optional status message
 */
export const setDoNotDisturb = async (userId, statusMessage = 'Do not disturb') => {
  return setUserStatus(userId, 'DO_NOT_DISTURB', statusMessage);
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

