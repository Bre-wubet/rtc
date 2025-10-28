/**
 * Mediasoup Service
 * SFU (Selective Forwarding Unit) for advanced WebRTC topologies
 * Handles worker, router, and transport management
 */
import mediasoup from 'mediasoup';
import mediasoupConfig from '../config/mediasoupConfig.js';
import config from '../config/env.js';
import logger from '../utils/logger.js';

// Store workers and routers
let worker = null;
const routers = new Map(); // roomId -> router
const transports = new Map(); // socketId -> transport
const producers = new Map(); // producerId -> producer
const consumers = new Map(); // consumerId -> consumer

/**
 * Initialize Mediasoup worker
 */
export const initializeMediasoup = async () => {
  if (!config.mediasoupEnabled) {
    logger.info('Mediasoup is disabled. Using P2P mode.');
    return null;
  }

  try {
    logger.info('Initializing Mediasoup worker...');

    worker = await mediasoup.createWorker({
      logLevel: mediasoupConfig.worker.logLevel,
      logTags: mediasoupConfig.worker.logTags,
      rtcMinPort: mediasoupConfig.worker.rtcMinPort,
      rtcMaxPort: mediasoupConfig.worker.rtcMaxPort,
    });

    worker.on('died', () => {
      logger.error('Mediasoup worker died, exiting...');
      process.exit(1);
    });

    logger.info('✅ Mediasoup worker initialized');

    return worker;
  } catch (error) {
    logger.error('Error initializing Mediasoup worker:', error);
    throw error;
  }
};

/**
 * Create router for a room
 * @param {string} roomId - Room ID
 */
export const createRoomRouter = async (roomId) => {
  if (!worker) {
    throw new Error('Mediasoup worker not initialized');
  }

  try {
    // Create router with configured codecs
    const router = await worker.createRouter({
      mediaCodecs: mediasoupConfig.router.mediaCodecs,
    });

    routers.set(roomId, router);

    logger.info(`Router created for room: ${roomId}`);

    return {
      id: router.id,
      rtpCapabilities: router.rtpCapabilities,
    };
  } catch (error) {
    logger.error('Error creating room router:', error);
    throw error;
  }
};

/**
 * Get router for a room
 * @param {string} roomId - Room ID
 */
export const getRoomRouter = (roomId) => {
  return routers.get(roomId);
};

/**
 * Create WebRTC transport
 * @param {string} roomId - Room ID
 * @param {string} socketId - Socket ID
 * @param {Object} config - Transport configuration
 */
export const createTransport = async (roomId, socketId, config = {}) => {
  const router = routers.get(roomId);
  if (!router) {
    throw new Error('Router not found for room');
  }

  try {
    const transport = await router.createWebRtcTransport({
      listenIps: config.listenIps || mediasoupConfig.webRtcServer.listenInfos,
      enableUdp: true,
      enableTcp: true,
      preferUdp: true,
      initialAvailableOutgoingBitrate: mediasoupConfig.transport.initialAvailableOutgoingBitrate,
    });

    const key = `${roomId}_${socketId}`;
    transports.set(key, transport);

    logger.info(`WebRTC transport created for room: ${roomId}, socket: ${socketId}`);

    return {
      id: transport.id,
      iceParameters: transport.iceParameters,
      iceCandidates: transport.iceCandidates,
      dtlsParameters: transport.dtlsParameters,
    };
  } catch (error) {
    logger.error('Error creating transport:', error);
    throw error;
  }
};

/**
 * Create producer (publish media)
 * @param {string} roomId - Room ID
 * @param {string} socketId - Socket ID
 * @param {Object} params - Producer parameters
 */
export const createProducer = async (roomId, socketId, params) => {
  const key = `${roomId}_${socketId}`;
  const transport = transports.get(key);

  if (!transport) {
    throw new Error('Transport not found');
  }

  try {
    const producer = await transport.produce({
      kind: params.kind, // 'audio' or 'video'
      rtpParameters: params.rtpParameters,
      paused: params.paused || false,
    });

    const producerId = `${roomId}_${producer.id}`;
    producers.set(producerId, producer);

    logger.info(`Producer created: ${producerId} (${params.kind})`);

    return {
      id: producer.id,
      kind: producer.kind,
      rtpParameters: producer.rtpParameters,
      paused: producer.paused,
    };
  } catch (error) {
    logger.error('Error creating producer:', error);
    throw error;
  }
};

/**
 * Create consumer (subscribe to media)
 * @param {string} roomId - Room ID
 * @param {string} socketId - Socket ID
 * @param {Object} params - Consumer parameters
 */
export const createConsumer = async (roomId, socketId, params) => {
  const router = routers.get(roomId);
  if (!router) {
    throw new Error('Router not found');
  }

  try {
    const consumer = await router.createConsumer({
      producerId: params.producerId,
      rtpCapabilities: params.rtpCapabilities,
      paused: true,
    });

    const key = `${roomId}_${socketId}`;
    const transport = transports.get(key);

    if (!transport) {
      throw new Error('Transport not found');
    }

    await transport.consume({
      producerId: params.producerId,
      rtpCapabilities: params.rtpCapabilities,
    });

    const consumerId = `${roomId}_${consumer.id}`;
    consumers.set(consumerId, consumer);

    logger.info(`Consumer created: ${consumerId}`);

    return {
      id: consumer.id,
      kind: consumer.kind,
      rtpParameters: consumer.rtpParameters,
      type: consumer.type,
      producerPaused: consumer.producerPaused,
    };
  } catch (error) {
    logger.error('Error creating consumer:', error);
    throw error;
  }
};

/**
 * Close transport
 * @param {string} roomId - Room ID
 * @param {string} socketId - Socket ID
 */
export const closeTransport = (roomId, socketId) => {
  const key = `${roomId}_${socketId}`;
  const transport = transports.get(key);

  if (transport) {
    transport.close();
    transports.delete(key);
    logger.info(`Transport closed for room: ${roomId}, socket: ${socketId}`);
  }
};

/**
 * Close all transports for a room
 * @param {string} roomId - Room ID
 */
export const closeRoomTransports = (roomId) => {
  const closed = [];

  for (const [key, transport] of transports.entries()) {
    if (key.startsWith(`${roomId}_`)) {
      transport.close();
      closed.push(key);
    }
  }

  closed.forEach((key) => transports.delete(key));

  if (closed.length > 0) {
    logger.info(`Closed ${closed.length} transports for room: ${roomId}`);
  }
};

/**
 * Get active producers in room
 * @param {string} roomId - Room ID
 */
export const getRoomProducers = (roomId) => {
  const roomProducers = [];

  for (const [key, producer] of producers.entries()) {
    if (key.startsWith(`${roomId}_`)) {
      roomProducers.push({
        id: producer.id,
        kind: producer.kind,
        paused: producer.paused,
      });
    }
  }

  return roomProducers;
};

/**
 * Check if Mediasoup is enabled
 */
export const isEnabled = () => {
  return config.mediasoupEnabled && worker !== null;
};

/**
 * Get worker process ID
 */
export const getWorkerPid = () => {
  return worker ? worker.pid : null;
};

export default {
  initializeMediasoup,
  createRoomRouter,
  getRoomRouter,
  createTransport,
  createProducer,
  createConsumer,
  closeTransport,
  closeRoomTransports,
  getRoomProducers,
  isEnabled,
  getWorkerPid,
};

