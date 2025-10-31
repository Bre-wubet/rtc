/**
 * Socket.IO Server Setup
 * Main Socket.IO configuration and initialization
 */
import { Server } from 'socket.io';
import prisma from '../../config/db.js';
import { socketAuth } from '../../middleware/socketAuth.js';
import { setupRoomHandlers } from './roomManager.js';
import { setupSignalingHandlers } from './signalingHandlers.js';
import { setupChatHandlers } from './chatHandler.js';
import { setupPresenceHandlers } from './presenceHandler.js';
import { setupCallHandlers } from './callHandler.js';
import { setupSfuHandlers } from './sfuHandlers.js';
import { updatePresence } from '../../services/presenceService.js';
import logger from '../../utils/logger.js';
import config from '../../config/env.js';
import { getRedisClient } from '../../config/redis.js';
import { SocketEvents } from './events.js';

let io = null;

/**
 * Initialize Socket.IO server
 * @param {Object} httpServer - HTTP server instance
 * @param {Object} redisAdapter - Redis adapter for Socket.IO (optional)
 */
export const initializeSocketIO = async (httpServer) => {
  try {
    // Create Socket.IO server with CORS configuration
    io = new Server(httpServer, {
      cors: {
        origin: config.allowedOrigins,
        methods: ['GET', 'POST'],
        credentials: true,
      },
      path: '/socket.io',
      transports: ['websocket', 'polling'],
    });

    // Configure Redis adapter if available
    const redisClient = await getRedisClient();
    if (redisClient) {
      const { createAdapter } = await import('@socket.io/redis-adapter');
      io.adapter(createAdapter(redisClient, redisClient.duplicate()));
      logger.info('✅ Redis adapter configured for Socket.IO');
    }

    // Apply authentication middleware
    io.use(socketAuth);

    // Connection handler
    io.on('connection', async (socket) => {
      logger.info(`Socket connected: ${socket.user?.username} (${socket.id})`);

      // Join user's personal room for direct messaging/calling
      if (socket.userId) {
        const userRoom = `user:${socket.userId}`;
        socket.join(userRoom);
        logger.debug(`User ${socket.user.username} joined personal room: ${userRoom}`);
        
        try {
          const presenceData = {
            isOnline: true,
            status: 'ONLINE',
            device: socket.handshake.headers['user-agent'] || 'Unknown device',
            // Try to get location from headers or IP
            location: socket.handshake.headers['x-forwarded-for'] || 
                      socket.handshake.address || 
                      'Unknown location'
          };
          
          await updatePresence(socket.userId, presenceData);
          
          // Broadcast to all users that this user is now online
          io.emit(SocketEvents.PRESENCE_UPDATED, {
            userId: socket.userId,
            username: socket.user?.username,
            status: 'ONLINE',
            isOnline: true,
            device: presenceData.device,
            location: presenceData.location,
            lastSeen: new Date()
          });
        } catch (error) {
          logger.error('Error updating presence on connect:', error);
        }
      }

      // Setup event handlers
      setupRoomHandlers(io, socket);
      setupSignalingHandlers(io, socket);
      setupChatHandlers(io, socket);
      setupPresenceHandlers(io, socket);
      setupCallHandlers(io, socket);
      setupSfuHandlers(io, socket);

      // Handle disconnection
      socket.on('disconnect', async (reason) => {
        logger.info(`Socket disconnected: ${socket.user?.username} (${reason})`);
        
        // Update user status to offline and presence
        // Only update if socket has userId (was authenticated)
        if (socket.userId) {
          try {
            const presenceData = {
              isOnline: false,
              status: 'OFFLINE',
              lastActive: new Date()
            };
            
            await updatePresence(socket.userId, presenceData);
            
            // Broadcast to all users that this user is now offline
            io.emit(SocketEvents.PRESENCE_UPDATED, {
              userId: socket.userId,
              username: socket.user?.username,
              status: 'OFFLINE',
              isOnline: false,
              lastSeen: new Date()
            });
            
            logger.debug(`Marked user ${socket.userId} offline on disconnect`);
          } catch (error) {
            logger.error('Error handling disconnect:', error);
          }
        }
        
        // Leave all rooms
        try {
          const rooms = Array.from(socket.rooms);
          rooms.forEach((roomId) => {
            if (roomId !== socket.id) {
              socket.leave(roomId);
            }
          });
        } catch (error) {
          logger.error('Error leaving rooms on disconnect:', error);
        }
      });

      // Emit authenticated event
      socket.emit(SocketEvents.AUTHENTICATED, {
        userId: socket.user?.id,
        username: socket.user?.username,
      });
    });

    logger.info('✅ Socket.IO server initialized');
    return io;
  } catch (error) {
    logger.error('❌ Failed to initialize Socket.IO:', error);
    throw error;
  }
};

/**
 * Get Socket.IO instance
 */
export const getSocketIO = () => {
  if (!io) {
    throw new Error('Socket.IO not initialized');
  }
  return io;
};

export default {
  initializeSocketIO,
  getSocketIO,
};

