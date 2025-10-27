/**
 * Helper Utilities
 * Common helper functions used across the application
 */
import { v4 as uuidv4 } from 'uuid';
import { createHash } from 'crypto';

/**
 * Generate unique ID
 * @returns {string} UUID v4
 */
export const generateId = () => uuidv4();

/**
 * Generate short ID (12 characters)
 * @returns {string} Short unique ID
 */
export const generateShortId = () => {
  return Math.random().toString(36).substring(2, 15);
};

/**
 * Hash string using SHA-256
 * @param {string} str - String to hash
 * @returns {string} Hashed string
 */
export const hashString = (str) => {
  return createHash('sha256').update(str).digest('hex');
};

/**
 * Sanitize user input
 * @param {string} input - User input
 * @returns {string} Sanitized input
 */
export const sanitizeInput = (input) => {
  if (typeof input !== 'string') return '';
  return input
    .trim()
    .replace(/[<>]/g, '')
    .slice(0, 10000); // Limit length
};

/**
 * Validate email format
 * @param {string} email - Email address
 * @returns {boolean} Is valid email
 */
export const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validate phone number format (basic)
 * @param {string} phone - Phone number
 * @returns {boolean} Is valid phone number
 */
export const isValidPhone = (phone) => {
  const phoneRegex = /^\+?[1-9]\d{1,14}$/;
  return phoneRegex.test(phone);
};

/**
 * Get room type based on participant count
 * @param {number} participantCount - Number of participants
 * @returns {string} Room type
 */
export const inferRoomType = (participantCount) => {
  if (participantCount === 2) return 'ONE_TO_ONE';
  if (participantCount === 1) return 'ONE_TO_MANY'; // Host + 1+ participants
  return 'MANY_TO_MANY';
};

/**
 * Deep clone object
 * @param {Object} obj - Object to clone
 * @returns {Object} Cloned object
 */
export const deepClone = (obj) => {
  return JSON.parse(JSON.stringify(obj));
};

/**
 * Delay execution
 * @param {number} ms - Milliseconds to delay
 * @returns {Promise} Promise that resolves after delay
 */
export const delay = (ms) => {
  return new Promise((resolve) => setTimeout(resolve, ms));
};

/**
 * Retry async function
 * @param {Function} fn - Async function to retry
 * @param {number} maxAttempts - Maximum retry attempts
 * @param {number} delayMs - Delay between attempts
 * @returns {Promise} Result of function
 */
export const retry = async (fn, maxAttempts = 3, delayMs = 1000) => {
  let lastError;
  
  for (let i = 0; i < maxAttempts; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (i < maxAttempts - 1) {
        await delay(delayMs);
      }
    }
  }
  
  throw lastError;
};

/**
 * Format duration in seconds to human readable string
 * @param {number} seconds - Duration in seconds
 * @returns {string} Formatted duration
 */
export const formatDuration = (seconds) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
};

/**
 * Calculate call duration
 * @param {Date} startTime - Call start time
 * @param {Date} endTime - Call end time
 * @returns {number} Duration in seconds
 */
export const calculateCallDuration = (startTime, endTime) => {
  return Math.floor((endTime - startTime) / 1000);
};

/**
 * Check if two arrays have common elements
 * @param {Array} arr1 - First array
 * @param {Array} arr2 - Second array
 * @returns {boolean} Has common elements
 */
export const hasCommonElements = (arr1, arr2) => {
  return arr1.some((item) => arr2.includes(item));
};

/**
 * Format error for logging
 * @param {Error} error - Error object
 * @returns {string} Formatted error message
 */
export const formatError = (error) => {
  return {
    message: error.message,
    stack: error.stack,
    name: error.name,
  };
};

export default {
  generateId,
  generateShortId,
  hashString,
  sanitizeInput,
  isValidEmail,
  isValidPhone,
  inferRoomType,
  deepClone,
  delay,
  retry,
  formatDuration,
  calculateCallDuration,
  hasCommonElements,
  formatError,
};

