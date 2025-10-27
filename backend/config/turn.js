/**
 * TURN Server Configuration
 * Provides ICE candidates for WebRTC connections through NATs
 */
import config from './env.js';
import crypto from 'crypto';

/**
 * Generate TURN credentials (short-lived)
 * @param {string} username - Username
 * @param {number} ttl - Time to live in seconds
 * @returns {Object} TURN credentials
 */
export const generateTurnCredentials = (username, ttl = 86400) => {
  const unixTimeStamp = Math.floor(Date.now() / 1000) + ttl;
  const user = `${unixTimeStamp}:${username}`;
  const password = generateTurnPassword(user);
  
  return {
    username: user,
    password: password,
    urls: config.turnUrls,
    ttl,
  };
};

/**
 * Generate TURN password using HMAC
 */
const generateTurnPassword = (username) => {
  if (!config.turnCredential) {
    return crypto.randomBytes(16).toString('hex');
  }
  return crypto
    .createHmac('sha1', config.turnCredential)
    .update(username)
    .digest('base64');
};

/**
 * Get ICE servers configuration
 * @param {string} userId - User ID for credentials
 * @returns {Object} ICE servers config
 */
export const getIceServers = (userId) => {
  const iceServers = [
    {
      urls: ['stun:stun.l.google.com:19302'],
    },
    {
      urls: ['stun:stun1.l.google.com:19302'],
    },
  ];

  // Add TURN servers if configured
  if (config.turnUrls && config.turnUrls.length > 0) {
    const credentials = generateTurnCredentials(userId);
    
    iceServers.push({
      urls: config.turnUrls,
      username: credentials.username,
      credential: credentials.password,
    });
  }

  return iceServers;
};

export default {
  getIceServers,
  generateTurnCredentials,
};

