/**
 * WebRTC DataChannel Handler
 * Manages real-time data channels for chat and file transfer
 */
import { DATA_CHANNEL, MESSAGE_TYPE } from '../../utils/constants.js';
import logger from '../../utils/logger.js';

// Store data channels per user
const dataChannels = new Map();

/**
 * Setup data channel for a peer connection
 * @param {string} userId - User ID
 * @param {string} peerId - Peer connection ID
 * @param {RTCDataChannel} channel - Data channel
 */
export const setupDataChannel = (userId, peerId, channel) => {
  const key = `${userId}_${peerId}`;
  
  // Store channel
  if (!dataChannels.has(key)) {
    dataChannels.set(key, channel);
    
    // Setup event listeners
    channel.onopen = () => {
      logger.info(`Data channel opened: ${userId} -> ${peerId}`);
    };

    channel.onclose = () => {
      logger.info(`Data channel closed: ${userId} -> ${peerId}`);
      dataChannels.delete(key);
    };

    channel.onerror = (error) => {
      logger.error(`Data channel error: ${key}:`, error);
    };

    channel.onmessage = (event) => {
      handleDataChannelMessage(userId, peerId, event.data);
    };
  }
};

/**
 * Handle incoming data channel message
 * @param {string} userId - User ID
 * @param {string} peerId - Peer connection ID
 * @param {*} data - Message data
 */
const handleDataChannelMessage = (userId, peerId, data) => {
  try {
    const message = JSON.parse(data);
    
    logger.debug(`Data channel message from ${userId}:`, {
      type: message.type,
      label: message.label,
    });

    // Handle different message types
    switch (message.type) {
      case MESSAGE_TYPE.TEXT:
        handleTextMessage(userId, peerId, message);
        break;
      case MESSAGE_TYPE.FILE:
        handleFileMessage(userId, peerId, message);
        break;
      case MESSAGE_TYPE.SIGNAL:
        handleSignalMessage(userId, peerId, message);
        break;
      default:
        logger.warn(`Unknown message type: ${message.type}`);
    }
  } catch (error) {
    logger.error('Error handling data channel message:', error);
  }
};

/**
 * Handle text message via data channel
 */
const handleTextMessage = (userId, peerId, message) => {
  logger.info(`Text message from ${userId} to ${peerId}: ${message.content}`);
  // Message will be processed by the receiving peer's client
};

/**
 * Handle file message via data channel
 */
const handleFileMessage = (userId, peerId, message) => {
  logger.info(`File message from ${userId} to ${peerId}: ${message.fileName}`);
  // File will be processed by the receiving peer's client
};

/**
 * Handle signal message via data channel
 */
const handleSignalMessage = (userId, peerId, message) => {
  logger.debug(`Signal message from ${userId} to ${peerId}`);
  // Signal will be processed by the receiving peer's client
};

/**
 * Send message via data channel
 * @param {string} userId - User ID
 * @param {string} peerId - Peer connection ID
 * @param {Object} message - Message object
 */
export const sendDataChannelMessage = (userId, peerId, message) => {
  const key = `${userId}_${peerId}`;
  const channel = dataChannels.get(key);

  if (channel && channel.readyState === 'open') {
    channel.send(JSON.stringify(message));
  } else {
    logger.warn(`Cannot send message: Data channel not open for ${key}`);
  }
};

/**
 * Close data channel
 * @param {string} userId - User ID
 * @param {string} peerId - Peer connection ID
 */
export const closeDataChannel = (userId, peerId) => {
  const key = `${userId}_${peerId}`;
  const channel = dataChannels.get(key);

  if (channel) {
    channel.close();
    dataChannels.delete(key);
    logger.info(`Data channel closed: ${key}`);
  }
};

/**
 * Get all data channels for a user
 * @param {string} userId - User ID
 * @returns {Array} List of data channels
 */
export const getUserDataChannels = (userId) => {
  const userChannels = [];
  
  for (const [key, channel] of dataChannels.entries()) {
    if (key.startsWith(`${userId}_`)) {
      userChannels.push({
        key,
        channel,
        peerId: key.split('_')[1],
      });
    }
  }
  
  return userChannels;
};

/**
 * Broadcast to all user's data channels
 * @param {string} userId - User ID
 * @param {Object} message - Message to broadcast
 */
export const broadcastDataChannel = (userId, message) => {
  const userChannels = getUserDataChannels(userId);
  
  userChannels.forEach(({ channel }) => {
    if (channel.readyState === 'open') {
      channel.send(JSON.stringify(message));
    }
  });
};

export default {
  setupDataChannel,
  sendDataChannelMessage,
  closeDataChannel,
  getUserDataChannels,
  broadcastDataChannel,
};

