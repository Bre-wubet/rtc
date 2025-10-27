/**
 * Presence Handler
 * Manages user online/offline status and presence updates
 */
import prisma from '../../config/db.js';
import logger from '../../utils/logger.js';
import SocketEvents from './events.js';

/**
 * Setup presence handlers
 */
export const setupPresenceHandlers = (io, socket) => {
  /**
   * Update user presence
   */
  socket.on(SocketEvents.UPDATE_PRESENCE, async (data) => {
    try {
      const { status } = data;

      if (!status) {
        return socket.emit(SocketEvents.ERROR, {
          message: 'Status is required',
        });
      }

      // Update user status in database
      await prisma.user.update({
        where: { id: socket.userId },
        data: {
          status: status.toUpperCase(),
          lastSeen: new Date(),
        },
      });

      // Update or create presence record
      await prisma.presence.upsert({
        where: { userId: socket.userId },
        create: {
          userId: socket.userId,
          isOnline: status.toUpperCase() === 'ONLINE',
        },
        update: {
          isOnline: status.toUpperCase() === 'ONLINE',
          lastActive: new Date(),
        },
      });

      // Get user's rooms and notify participants
      const userRooms = await prisma.roomParticipant.findMany({
        where: {
          userId: socket.userId,
          leftAt: null,
        },
        include: { room: true },
      });

      // Notify all rooms the user is in
      userRooms.forEach(({ room }) => {
        socket.to(room.id).emit(SocketEvents.USER_STATUS_CHANGED, {
          userId: socket.userId,
          username: socket.user.username,
          status: status.toUpperCase(),
        });
      });

      logger.debug(`Presence updated for ${socket.user.username}: ${status}`);
    } catch (error) {
      logger.error('Error updating presence:', error);
      socket.emit(SocketEvents.ERROR, {
        message: 'Failed to update presence',
        error: error.message,
      });
    }
  });

  /**
   * Get online users in a room
   */
  socket.on('get_online_users', async (data) => {
    try {
      const { roomId } = data;

      if (!roomId) {
        return socket.emit(SocketEvents.ERROR, {
          message: 'Room ID is required',
        });
      }

      // Get all participants in the room
      const participants = await prisma.roomParticipant.findMany({
        where: {
          roomId,
          leftAt: null,
        },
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

      // Filter online users
      const onlineUsers = participants.filter(
        (p) => p.user.status === 'ONLINE'
      );

      socket.emit('online_users', {
        roomId,
        onlineUsers,
      });
    } catch (error) {
      logger.error('Error getting online users:', error);
      socket.emit(SocketEvents.ERROR, {
        message: 'Failed to get online users',
        error: error.message,
      });
    }
  });
};

export default {
  setupPresenceHandlers,
};

