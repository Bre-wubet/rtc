/**
 * Presence Handler
 * Manages user online/offline status and presence updates
 */
import prisma from '../../config/db.js';
import logger from '../../utils/logger.js';
import SocketEvents from './events.js';
import { updatePresence } from '../../services/presenceService.js';

/**
 * Helper function to check if a user has an active socket connection
 * @param {Object} io - Socket.IO server instance
 * @param {string} userId - User ID to check
 * @returns {boolean} True if user has active connection
 */
const hasActiveSocketConnection = (io, userId) => {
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

/**
 * Setup presence handlers
 */
export const setupPresenceHandlers = (io, socket) => {
  // Note: connect/disconnect presence updates are centrally handled in core/socket/index.js

  /**
   * Get online users
   */
  socket.on(SocketEvents.GET_ONLINE_USERS, async () => {
    try {
      // Get all users with ONLINE status from database
      const onlineUsers = await prisma.presence.findMany({
        where: {
          status: {
            in: ['ONLINE', 'AWAY', 'BUSY', 'IN_CALL', 'IDLE']
          }
        },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              avatar: true,
              status: true,
              lastSeen: true
            }
          }
        }
      });
      
      // Filter to only users with active socket connections
      const activeUsers = onlineUsers.filter((presence) => {
        return hasActiveSocketConnection(io, presence.userId);
      });
      
      // Format the response
      const formattedUsers = activeUsers.map(presence => ({
        userId: presence.userId,
        username: presence.user.username,
        avatar: presence.user.avatar,
        status: presence.status,
        statusMessage: presence.statusMessage,
        lastSeen: presence.user.lastSeen,
        device: presence.device,
        location: presence.location
      }));
      
      // Send the online users to the requesting client
      socket.emit(SocketEvents.ONLINE_USERS, {
        users: formattedUsers
      });
      
      logger.debug(`Sent online users list to user ${socket.user.username} (${activeUsers.length} active of ${onlineUsers.length} total)`);
    } catch (error) {
      logger.error('Error getting online users:', error);
      socket.emit(SocketEvents.ERROR, {
        message: 'Failed to get online users'
      });
    }
  });

  /**
 * Update user presence
 */
socket.on(SocketEvents.UPDATE_PRESENCE, async (data) => {
  try {
    const { status, statusMessage, device, location } = data;

    if (!status) {
      return socket.emit(SocketEvents.ERROR, {
        message: 'Status is required',
      });
    }

    // Validate status
    const validStatuses = ['ONLINE', 'OFFLINE', 'AWAY', 'BUSY', 'IN_CALL', 'IDLE', 'DO_NOT_DISTURB'];
    const normalizedStatus = status.toUpperCase();
    
    if (!validStatuses.includes(normalizedStatus)) {
      return socket.emit(SocketEvents.ERROR, {
        message: `Invalid status: ${status}. Valid statuses are: ${validStatuses.join(', ')}`,
      });
    }
    
    // Create presence data object
    const presenceData = {
      isOnline: normalizedStatus !== 'OFFLINE',
      status: normalizedStatus,
      statusMessage,
      device: device || socket.handshake.headers['user-agent'],
      location
    };
    
    // Update presence using the service
    await updatePresence(socket.userId, presenceData);

    // Get user's rooms and notify participants
    const userRooms = await prisma.roomParticipant.findMany({
      where: {
        userId: socket.userId,
        leftAt: null,
      },
      include: { room: true },
    });

    // Get user details for broadcasting
    const user = await prisma.user.findUnique({
      where: {
        id: socket.userId,
      },
      select: {
        id: true,
        username: true,
        avatar: true,
        status: true,
        lastSeen: true,
        presence: true,
      },
    });

    if (!user) {
      return;
    }

    // Prepare presence update payload
     const presencePayload = {
       userId: user.id,
       username: user.username,
       avatar: user.avatar,
       status: presenceData.status,
       statusMessage: presenceData.statusMessage,
       lastSeen: user.lastSeen,
       device: presenceData.device,
       location: presenceData.location
     };

    // Broadcast to all connected users
    io.emit(SocketEvents.PRESENCE_UPDATED, presencePayload);

    // Also notify all rooms the user is in with specific room event
     userRooms.forEach(({ room }) => {
       socket.to(room.id).emit(SocketEvents.USER_STATUS_CHANGED, {
         userId: socket.userId,
         username: socket.user.username,
         status: presenceData.status,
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
  // Deprecated alias; prefer SocketEvents.GET_ONLINE_USERS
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

      // Filter online users - only those with active socket connections
      const onlineUsers = participants.filter(
        (p) => {
          // Check both database status and active socket connection
          const hasActiveConnection = hasActiveSocketConnection(io, p.user.id);
          return p.user.status === 'ONLINE' && hasActiveConnection;
        }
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

