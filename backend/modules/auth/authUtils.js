/**
 * Authentication Utilities
 * Helper functions for authentication
 */
import jwt from 'jsonwebtoken';
import config from '../../config/env.js';

/**
 * Extract token from request
 */
export const extractToken = (req) => {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }

  return null;
};

/**
 * Decode token without verification
 */
export const decodeToken = (token) => {
  return jwt.decode(token);
};

/**
 * Check if token is expired
 */
export const isTokenExpired = (token) => {
  try {
    const decoded = jwt.decode(token);
    
    if (!decoded || !decoded.exp) {
      return true;
    }

    return decoded.exp < Date.now() / 1000;
  } catch (error) {
    return true;
  }
};

export default {
  extractToken,
  decodeToken,
  isTokenExpired,
};

