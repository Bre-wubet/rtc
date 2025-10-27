/**
 * JWT Utilities
 * Token generation and verification
 */
import jwt from 'jsonwebtoken';
import config from '../config/env.js';

/**
 * Generate JWT token
 * @param {Object} payload - Token payload
 * @param {string} expiration - Token expiration (default from config)
 * @returns {string} JWT token
 */
export const generateToken = (payload, expiration = config.jwtExpiration) => {
  return jwt.sign(payload, config.jwtSecret, {
    expiresIn: expiration,
  });
};

/**
 * Verify JWT token
 * @param {string} token - JWT token
 * @returns {Object} Decoded token payload
 */
export const verifyToken = (token) => {
  try {
    return jwt.verify(token, config.jwtSecret);
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
};

/**
 * Decode token without verification (for inspection)
 * @param {string} token - JWT token
 * @returns {Object} Decoded payload
 */
export const decodeToken = (token) => {
  return jwt.decode(token);
};

/**
 * Generate socket token for real-time connections
 * @param {Object} payload - Token payload (userId, username, etc.)
 * @param {number} ttl - Time to live in seconds (default 24 hours)
 * @returns {string} Socket token
 */
export const generateSocketToken = (payload, ttl = 86400) => {
  const expiration = Math.floor(Date.now() / 1000) + ttl;
  
  return jwt.sign(
    { ...payload, type: 'socket', exp: expiration },
    config.jwtSecret
  );
};

/**
 * Verify socket token
 * @param {string} token - Socket token
 * @returns {Object} Decoded socket token payload
 */
export const verifySocketToken = (token) => {
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    
    if (decoded.type !== 'socket') {
      throw new Error('Invalid token type');
    }
    
    return decoded;
  } catch (error) {
    throw new Error('Invalid or expired socket token');
  }
};

export default {
  generateToken,
  verifyToken,
  decodeToken,
  generateSocketToken,
  verifySocketToken,
};

