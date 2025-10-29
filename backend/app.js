/**
 * Express Application Setup
 * Main application configuration with middleware and routes
 */
import express from 'express';
import cors from 'cors';
import config from './config/env.js';
import logger from './utils/logger.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createRateLimiter } from './middleware/rateLimiter.js';

// Import routes
import authRoutes from './modules/auth/authRoute.js';
import roomRoutes from './modules/room/roomRoutes.js';
import messageRoutes from './modules/message/messageRoutes.js';
import callRoutes from './modules/call/callRoutes.js';
import communicationRoutes from './modules/communication/communicationRoutes.js';

// Create Express app
const app = express();

// Trust proxy (important for Socket.IO behind nginx/reverse proxy)
app.set('trust proxy', 1);

// CORS configuration
app.use(
  cors({
    origin: config.allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })
);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve static files from uploads directory
app.use('/uploads', express.static('storage/uploads'));

// Request logging
app.use((req, res, next) => {
  logger.logRequest(req);
  next();
});

// Rate limiting
app.use(
  createRateLimiter(
    config.rateLimitWindowMs,
    config.rateLimitMaxRequests
  )
);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/calls', callRoutes);
app.use('/api/communication', communicationRoutes);

// 404 handler
app.use(notFoundHandler);

// Error handler (must be last)
app.use(errorHandler);

// Log app configuration
logger.info('Express app configured');
logger.info(`Environment: ${config.nodeEnv}`);
logger.info(`Allowed origins: ${config.allowedOrigins.join(', ')}`);

export default app;

