/**
 * Presence Service
 * Manages user online/offline status and real-time updates
 */
import prisma from '../config/db.js';
import logger from '../utils/logger.js';

/**
 * Update user presence status
 * @param {string} userId - User ID
 * @param {Object|boolean} presenceUpdate - Presence data or legacy boolean
 *        When object: { isOnline, status, statusMessage, device, location, lastActive }
 */
export const updatePresence = async (userId, presenceUpdate) => {
  try {
    const isObjectPayload = typeof presenceUpdate === 'object' && presenceUpdate !== null;
    const isOnline = isObjectPayload ? Boolean(presenceUpdate.isOnline) : Boolean(presenceUpdate);
    const status = isObjectPayload
      ? (presenceUpdate.status || (isOnline ? 'ONLINE' : 'OFFLINE'))
      : (isOnline ? 'ONLINE' : 'OFFLINE');
    const statusMessage = isObjectPayload ? presenceUpdate.statusMessage : undefined;
    const device = isObjectPayload ? presenceUpdate.device : undefined;
    const location = isObjectPayload ? presenceUpdate.location : undefined;
    const lastActive = isObjectPayload && presenceUpdate.lastActive ? new Date(presenceUpdate.lastActive) : new Date();

    // Update or create presence record
    await prisma.presence.upsert({
      where: { userId },
      update: {
        isOnline,
        status,
        statusMessage,
        device,
        location,
        lastActive,
      },
      create: {
        userId,
        isOnline,
        status,
        statusMessage,
        device,
        location,
        lastActive,
      },
    });

    // Also update user status
    await prisma.user.update({
      where: { id: userId },
      data: {
        status,
        lastSeen: new Date(),
      },
    });

    logger.debug(`Presence updated: ${userId} -> ${status}`);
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
 * @param {Object} io - Optional Socket.IO instance to verify active connections
 * @returns {Array} List of online users
 */
export const getOnlineUsers = async (io = null) => {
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

    // If io is provided, filter to only users with active socket connections
    if (io) {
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

      return users.filter(user => hasActiveSocketConnection(user.id));
    }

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

