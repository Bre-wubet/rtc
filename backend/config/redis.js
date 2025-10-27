/**
 * Redis Configuration
 * Used for Socket.IO adapter and caching
 */
import { createClient } from 'redis';
import logger from '../utils/logger.js';
import config from './env.js';

let redisClient = null;

export const getRedisClient = async () => {
  if (redisClient && redisClient.isReady) {
    return redisClient;
  }

  try {
    redisClient = createClient({
      socket: {
        host: config.redisHost,
        port: config.redisPort,
        ...(config.redisPassword && { password: config.redisPassword }),
      },
    });

    redisClient.on('error', (err) => {
      logger.error('Redis Client Error:', err);
    });

    redisClient.on('connect', () => {
      logger.info('✅ Redis connected successfully');
    });

    await redisClient.connect();
    return redisClient;
  } catch (error) {
    logger.error('❌ Redis connection failed:', error);
    return null;
  }
};

export const closeRedisConnection = async () => {
  if (redisClient) {
    await redisClient.quit();
    logger.info('Redis connection closed');
  }
};

// Graceful shutdown
process.on('beforeExit', async () => {
  await closeRedisConnection();
});

export default getRedisClient;

