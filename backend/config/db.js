/**
 * Database Configuration
 * Prisma Client setup with connection pooling
 */
import { PrismaClient } from '../generated/prisma/index.js';
import logger from '../utils/logger.js';

// Initialize Prisma Client
const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

// Connection handling
export const connectDb = async () => {
  try {
    await prisma.$connect();
    logger.info('✅ Database connected successfully');
  } catch (error) {
    logger.error('❌ Database connection failed:', error);
    process.exit(1);
  }
};

export const disconnectDb = async () => {
  await prisma.$disconnect();
  logger.info('Database disconnected');
};

// Graceful shutdown
process.on('beforeExit', async () => {
  await disconnectDb();
});

export default prisma;

