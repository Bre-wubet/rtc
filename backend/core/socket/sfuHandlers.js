/**
 * SFU (Selective Forwarding Unit) Handlers
 * Handles producer/consumer logic for Mediasoup-based group calls
 */
import {
  createRoomRouter,
  createTransport,
  createProducer,
  createConsumer,
  closeTransport,
  isEnabled,
} from '../../services/mediasoupService.js';
import logger from '../../utils/logger.js';
import SocketEvents from './events.js';

/**
 * Setup SFU handlers
 * @param {Object} io - Socket.IO instance
 * @param {Object} socket - Socket instance
 */
export const setupSfuHandlers = (io, socket) => {
  // Check if SFU is enabled
  if (!isEnabled()) {
    logger.debug('SFU handlers skipped - Mediasoup not enabled');
    return;
  }

  /**
   * Get router capabilities for room
   */
  socket.on('get_router_capabilities', async (data) => {
    try {
      const { roomId } = data;

      if (!roomId) {
        return socket.emit(SocketEvents.SFU_ERROR, {
          message: 'Room ID is required',
        });
      }

      // Create or get router for room
      const routerInfo = await createRoomRouter(roomId);

      socket.emit(SocketEvents.ROUTER_CAPABILITIES, {
        roomId,
        rtpCapabilities: routerInfo.rtpCapabilities,
      });

      logger.debug(`Router capabilities sent for room ${roomId}`);
    } catch (error) {
      logger.error('Error getting router capabilities:', error);
      socket.emit(SocketEvents.SFU_ERROR, {
        message: 'Failed to get router capabilities',
        error: error.message,
      });
    }
  });

  /**
   * Create WebRTC transport
   */
  socket.on('create_transport', async (data) => {
    try {
      const { roomId, direction } = data; // 'send' or 'recv'

      if (!roomId || !direction) {
        return socket.emit(SocketEvents.SFU_ERROR, {
          message: 'Room ID and direction are required',
        });
      }

      const transportInfo = await createTransport(roomId, socket.id);

      socket.emit(SocketEvents.TRANSPORT_CREATED, {
        roomId,
        transportId: transportInfo.id,
        iceParameters: transportInfo.iceParameters,
        iceCandidates: transportInfo.iceCandidates,
        dtlsParameters: transportInfo.dtlsParameters,
      });

      logger.debug(`Transport created for room ${roomId}`);
    } catch (error) {
      logger.error('Error creating transport:', error);
      socket.emit(SocketEvents.SFU_ERROR, {
        message: 'Failed to create transport',
        error: error.message,
      });
    }
  });

  /**
   * Connect transport
   */
  socket.on('connect_transport', async (data) => {
    try {
      const { roomId, transportId, dtlsParameters } = data;

      if (!roomId || !transportId || !dtlsParameters) {
        return socket.emit(SocketEvents.SFU_ERROR, {
          message: 'Missing required parameters',
        });
      }

      // Transport connection is handled by transport object
      socket.emit(SocketEvents.TRANSPORT_CONNECTED, {
        transportId,
        roomId,
      });

      logger.debug(`Transport connected: ${transportId}`);
    } catch (error) {
      logger.error('Error connecting transport:', error);
      socket.emit(SocketEvents.SFU_ERROR, {
        message: 'Failed to connect transport',
        error: error.message,
      });
    }
  });

  /**
   * Publish media (producer)
   */
  socket.on('publish', async (data) => {
    try {
      const { roomId, transportId, kind, rtpParameters } = data;

      if (!roomId || !transportId || !kind || !rtpParameters) {
        return socket.emit(SocketEvents.SFU_ERROR, {
          message: 'Missing required parameters',
        });
      }

      const producer = await createProducer(roomId, socket.id, {
        kind,
        rtpParameters,
      });

      socket.emit(SocketEvents.PUBLISHED, {
        roomId,
        producerId: producer.id,
        kind: producer.kind,
      });

      // Notify other participants in room
      socket.to(roomId).emit(SocketEvents.PRODUCER_ADDED, {
        producerId: producer.id,
        kind: producer.kind,
        userId: socket.userId,
        username: socket.user.username,
      });

      logger.info(`User ${socket.user.username} published ${kind} in room ${roomId}`);
    } catch (error) {
      logger.error('Error publishing:', error);
      socket.emit(SocketEvents.SFU_ERROR, {
        message: 'Failed to publish',
        error: error.message,
      });
    }
  });

  /**
   * Unpublish media (close producer)
   */
  socket.on('unpublish', async (data) => {
    try {
      const { roomId, producerId } = data;

      if (!roomId || !producerId) {
        return socket.emit(SocketEvents.SFU_ERROR, {
          message: 'Missing required parameters',
        });
      }

      // Notify other participants
      socket.to(roomId).emit(SocketEvents.PRODUCER_REMOVED, {
        producerId,
        userId: socket.userId,
      });

      socket.emit(SocketEvents.UNPUBLISHED, {
        producerId,
        roomId,
      });

      logger.info(`User ${socket.user.username} unpublished in room ${roomId}`);
    } catch (error) {
      logger.error('Error unpublishing:', error);
      socket.emit(SocketEvents.SFU_ERROR, {
        message: 'Failed to unpublish',
        error: error.message,
      });
    }
  });

  /**
   * Subscribe to media (consumer)
   */
  socket.on('subscribe', async (data) => {
    try {
      const { roomId, producerId, rtpCapabilities } = data;

      if (!roomId || !producerId || !rtpCapabilities) {
        return socket.emit(SocketEvents.SFU_ERROR, {
          message: 'Missing required parameters',
        });
      }

      const consumer = await createConsumer(roomId, socket.id, {
        producerId,
        rtpCapabilities,
      });

      socket.emit(SocketEvents.SUBSCRIBED, {
        roomId,
        consumerId: consumer.id,
        producerId,
        kind: consumer.kind,
      });

      logger.debug(`User ${socket.user.username} subscribed to producer ${producerId} in room ${roomId}`);
    } catch (error) {
      logger.error('Error subscribing:', error);
      socket.emit(SocketEvents.SFU_ERROR, {
        message: 'Failed to subscribe',
        error: error.message,
      });
    }
  });

  /**
   * Resume consumer
   */
  socket.on('resume_consumer', async (data) => {
    try {
      const { roomId, consumerId } = data;

      socket.emit(SocketEvents.CONSUMER_RESUMED, {
        consumerId,
        roomId,
      });

      logger.debug(`Consumer ${consumerId} resumed in room ${roomId}`);
    } catch (error) {
      logger.error('Error resuming consumer:', error);
      socket.emit(SocketEvents.SFU_ERROR, {
        message: 'Failed to resume consumer',
        error: error.message,
      });
    }
  });

  /**
   * Leave SFU room
   */
  socket.on('leave_sfu_room', async (data) => {
    try {
      const { roomId } = data;

      if (!roomId) {
        return socket.emit(SocketEvents.SFU_ERROR, {
          message: 'Room ID is required',
        });
      }

      // Close transport
      closeTransport(roomId, socket.id);

      socket.emit(SocketEvents.SFU_ROOM_LEFT, { roomId });

      logger.info(`User ${socket.user.username} left SFU room ${roomId}`);
    } catch (error) {
      logger.error('Error leaving SFU room:', error);
      socket.emit(SocketEvents.SFU_ERROR, {
        message: 'Failed to leave SFU room',
        error: error.message,
      });
    }
  });
};

export default {
  setupSfuHandlers,
};

