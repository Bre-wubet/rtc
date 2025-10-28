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
import logger from '../../utils/logger.js';
import config from '../../config/env.js';
import { getRedisClient } from '../../config/redis.js';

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
    io.on('connection', (socket) => {
      logger.info(`Socket connected: ${socket.user?.username} (${socket.id})`);

      // Setup event handlers
      setupRoomHandlers(io, socket);
      setupSignalingHandlers(io, socket);
      setupChatHandlers(io, socket);
      setupPresenceHandlers(io, socket);
      setupCallHandlers(io, socket);

      // Handle disconnection
      socket.on('disconnect', async (reason) => {
        logger.info(`Socket disconnected: ${socket.user?.username} (${reason})`);
        
        // Update user status to offline
        try {
          await prisma.user.update({
            where: { id: socket.userId },
            data: { 
              status: 'OFFLINE',
              lastSeen: new Date(),
            },
          });

          // Leave all rooms
          const rooms = Array.from(socket.rooms);
          rooms.forEach((roomId) => {
            if (roomId !== socket.id) {
              socket.leave(roomId);
            }
          });
        } catch (error) {
          logger.error('Error handling disconnect:', error);
        }
      });

      // Emit authenticated event
      socket.emit('authenticated', {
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

