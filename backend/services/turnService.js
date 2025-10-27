/**
 * TURN Service
 * Provides TURN server credentials for WebRTC connections
 */
import config from '../config/turn.js';
import logger from '../utils/logger.js';

/**
 * Get TURN credentials for a user
 * @param {string} userId - User ID
 * @returns {Object} TURN credentials
 */
export const getTurnCredentials = (userId) => {
  try {
    const credentials = config.generateTurnCredentials(userId);
    
    logger.debug(`TURN credentials generated for user: ${userId}`);
    
    return credentials;
  } catch (error) {
    logger.error('Error getting TURN credentials:', error);
    throw error;
  }
};

/**
 * Get ICE servers configuration
 * @param {string} userId - User ID
 * @returns {Array} ICE servers
 */
export const getIceServers = (userId) => {
  try {
    const iceServers = config.getIceServers(userId);
    
    return iceServers;
  } catch (error) {
    logger.error('Error getting ICE servers:', error);
    throw error;
  }
};

/**
 * Validate TURN server accessibility
 * @param {string} turnUrl - TURN server URL
 * @returns {boolean} Is accessible
 */
export const validateTurnServer = async (turnUrl) => {
  try {
    // In production, implement actual TURN server validation
    logger.debug(`Validating TURN server: ${turnUrl}`);
    
    return true;
  } catch (error) {
    logger.error('Error validating TURN server:', error);
    return false;
  }
};

export default {
  getTurnCredentials,
  getIceServers,
  validateTurnServer,
};

