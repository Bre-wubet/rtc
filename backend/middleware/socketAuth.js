/**
 * Socket Authentication Middleware
 * Validates tokens for Socket.IO connections
 */
import { verifySocketToken } from '../utils/jwt.js';
import prisma from '../config/db.js';
import logger from '../utils/logger.js';

/**
 * Socket authentication middleware
 * Verifies socket tokens and attaches user data to socket
 */
export const socketAuth = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token || socket.handshake.query.token;

    if (!token) {
      logger.warn('Socket connection attempted without token');
      return next(new Error('Authentication required'));
    }

    // Verify socket token
    const decoded = verifySocketToken(token);

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        username: true,
        email: true,
        phoneNumber: true,
        avatarUrl: true,
        status: true,
      },
    });

    if (!user) {
      logger.warn(`Socket authentication failed: User not found (${decoded.userId})`);
      return next(new Error('User not found'));
    }

    // Update user status to online
    await prisma.user.update({
      where: { id: user.id },
      data: { status: 'ONLINE', lastSeen: new Date() },
    });

    // Attach user data to socket
    socket.userId = user.id;
    socket.user = user;
    socket.authenticated = true;

    logger.info(`Socket authenticated: ${user.username} (${user.id})`);

    next();
  } catch (error) {
    logger.error('Socket authentication failed:', error.message);
    return next(new Error('Authentication failed'));
  }
};

/**
 * Check if socket is authenticated
 */
export const isAuthenticated = (socket) => {
  return socket.authenticated === true && socket.userId;
};

/**
 * Get user from socket
 */
export const getSocketUser = (socket) => {
  if (!isAuthenticated(socket)) {
    throw new Error('Socket not authenticated');
  }
  return socket.user;
};

export default { socketAuth, isAuthenticated, getSocketUser };

