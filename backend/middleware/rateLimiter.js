/**
 * Rate Limiting Middleware
 * Prevents abuse by limiting request frequency
 */
import { SOCKET_EVENTS, RATE_LIMITS } from '../utils/constants.js';
import logger from '../utils/logger.js';

// In-memory rate limit store (use Redis for production)
const rateLimitStore = new Map();

/**
 * Rate limiter configuration
 */
export const createRateLimiter = (windowMs, maxRequests) => {
  return async (req, res, next) => {
    const key = req.ip || req.connection.remoteAddress;
    const now = Date.now();

    // Get user's request history
    const userRequests = rateLimitStore.get(key) || [];

    // Remove old requests outside the window
    const validRequests = userRequests.filter((timestamp) => now - timestamp < windowMs);

    if (validRequests.length >= maxRequests) {
      logger.warn(`Rate limit exceeded for IP: ${key}`);
      return res.status(429).json({
        success: false,
        message: 'Too many requests, please try again later',
        retryAfter: Math.ceil(windowMs / 1000),
      });
    }

    // Add current request
    validRequests.push(now);
    rateLimitStore.set(key, validRequests);

    next();
  };
};

/**
 * Socket.IO rate limiter
 */
export const socketRateLimiter = () => {
  const socketLimits = new Map();

  return async (socket, next) => {
    const userId = socket.userId || socket.id;
    const now = Date.now();

    // Get user's socket request history
    const userRequests = socketLimits.get(userId) || [];

    // Remove old requests (last 60 seconds)
    const validRequests = userRequests.filter((timestamp) => now - timestamp < 60000);

    if (validRequests.length >= RATE_LIMITS.MESSAGES_PER_MINUTE) {
      logger.warn(`Socket rate limit exceeded for user: ${userId}`);
      return next(new Error('Rate limit exceeded'));
    }

    // Add current request
    validRequests.push(now);
    socketLimits.set(userId, validRequests);

    next();
  };
};

/**
 * Cleanup old rate limit entries (run periodically)
 */
export const cleanupRateLimits = () => {
  setInterval(() => {
    const now = Date.now();
    const maxAge = 3600000; // 1 hour

    for (const [key, requests] of rateLimitStore.entries()) {
      const validRequests = requests.filter((timestamp) => now - timestamp < maxAge);
      
      if (validRequests.length === 0) {
        rateLimitStore.delete(key);
      } else {
        rateLimitStore.set(key, validRequests);
      }
    }

    logger.debug(`Rate limit cleanup: ${rateLimitStore.size} active entries`);
  }, 600000); // Run every 10 minutes
};

// Start cleanup
cleanupRateLimits();

export default {
  createRateLimiter,
  socketRateLimiter,
};

