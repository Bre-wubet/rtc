/**
 * Main Server Entry Point
 * Starts HTTP server and Socket.IO server
 */
import http from 'http';
import app from './app.js';
import config from './config/env.js';
import logger from './utils/logger.js';
import { connectDb } from './config/db.js';
import { initializeSocketIO } from './core/socket/index.js';
import { initializeMediasoup } from './services/mediasoupService.js';

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.IO
let io = null;

(async () => {
  try {
    // Connect to database
    await connectDb();

    // Log mediasoup config status for visibility
    logger.info(`Mediasoup enabled: ${config.mediasoupEnabled ? 'true' : 'false'}`);
    if (config.mediasoupEnabled) {
      logger.info(`Mediasoup announced IP: ${config.mediasoupAnnouncedIp || 'null'}`);
      logger.info(`Mediasoup UDP port: ${config.mediasoupRtcUdpPort}`);
    }

    // Initialize Mediasoup (optional, for SFU support)
    if (config.mediasoupEnabled) {
      try {
        const worker = await initializeMediasoup();
        if (worker) {
          logger.info(`✅ Mediasoup worker PID: ${worker.pid}`);
        } else {
          logger.warn('Mediasoup initialization returned no worker (worker is null)');
        }
      } catch (error) {
        logger.warn('Mediasoup initialization failed, falling back to P2P mode:', error.message);
      }
    }

    // Initialize Socket.IO
    io = await initializeSocketIO(server);

    // Start server
    const PORT = config.port;
    server.listen(PORT, () => {
      logger.info(`🚀 Server running on port ${PORT}`);
      logger.info(`📡 Socket.IO ready for connections`);
      logger.info(`🔗 Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
})();

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM signal received: closing HTTP server');
  
  // Close Socket.IO
  if (io) {
    io.close();
    logger.info('Socket.IO server closed');
  }
  
  // Close HTTP server
  server.close(() => {
    logger.info('HTTP server closed');
    
    // Disconnect from database
    import('./config/db.js').then(({ disconnectDb }) => {
      return disconnectDb();
    }).then(() => {
      logger.info('Graceful shutdown complete');
      process.exit(0);
    });
  });
});

process.on('SIGINT', async () => {
  logger.info('SIGINT signal received: closing HTTP server');
  
  if (io) {
    io.close();
  }
  
  server.close(() => {
    import('./config/db.js').then(({ disconnectDb }) => {
      return disconnectDb();
    }).then(() => {
      logger.info('Graceful shutdown complete');
      process.exit(0);
    });
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception:', error);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (error) => {
  logger.error('Unhandled rejection:', error);
  process.exit(1);
});

export { server, io };

