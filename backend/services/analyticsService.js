/**
 * Analytics Service
 * Tracks call metrics, user behavior, and system performance
 */
import prisma from '../config/db.js';
import logger from '../utils/logger.js';

/**
 * Track call event
 * @param {string} callId - Call ID
 * @param {string} eventType - Event type
 * @param {Object} eventData - Event data
 */
export const trackCallEvent = async (callId, eventType, eventData = {}) => {
  try {
    logger.debug(`Call event tracked: ${callId} - ${eventType}`, eventData);

    // In production, send to analytics service (e.g., Mixpanel, Amplitude)
    
    return {
      callId,
      eventType,
      eventData,
      timestamp: new Date(),
    };
  } catch (error) {
    logger.error('Error tracking call event:', error);
  }
};

/**
 * Update call metrics
 * @param {string} callId - Call ID
 * @param {Object} metrics - Call metrics
 */
export const updateCallMetrics = async (callId, metrics) => {
  try {
    const call = await prisma.call.findUnique({
      where: { id: callId },
      include: { mediaStreams: true },
    });

    if (call) {
      await prisma.call.update({
        where: { id: callId },
        data: {
          duration: metrics.duration,
          status: metrics.status,
        },
      });
    }

    logger.debug(`Call metrics updated for: ${callId}`, metrics);
  } catch (error) {
    logger.error('Error updating call metrics:', error);
  }
};

/**
 * Track user session
 * @param {string} userId - User ID
 * @param {string} action - Action performed
 * @param {Object} sessionData - Session data
 */
export const trackUserSession = async (userId, action, sessionData = {}) => {
  try {
    logger.debug(`User session tracked: ${userId} - ${action}`, sessionData);

    // In production, persist to analytics database or service
    
    return {
      userId,
      action,
      sessionData,
      timestamp: new Date(),
    };
  } catch (error) {
    logger.error('Error tracking user session:', error);
  }
};

/**
 * Get call statistics
 * @param {string} userId - User ID
 * @param {Date} startDate - Start date
 * @param {Date} endDate - End date
 * @returns {Object} Call statistics
 */
export const getCallStatistics = async (userId, startDate, endDate) => {
  try {
    const calls = await prisma.call.findMany({
      where: {
        OR: [
          { initiatorId: userId },
          { receiverId: userId },
        ],
        startedAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    const stats = {
      totalCalls: calls.length,
      completedCalls: calls.filter((c) => c.status === 'COMPLETED').length,
      missedCalls: calls.filter((c) => c.status === 'MISSED').length,
      averageDuration: 0,
      totalDuration: 0,
    };

    const completedCalls = calls.filter((c) => c.duration !== null);
    if (completedCalls.length > 0) {
      stats.totalDuration = completedCalls.reduce((sum, c) => sum + c.duration, 0);
      stats.averageDuration = Math.floor(stats.totalDuration / completedCalls.length);
    }

    return stats;
  } catch (error) {
    logger.error('Error getting call statistics:', error);
    throw error;
  }
};

export default {
  trackCallEvent,
  updateCallMetrics,
  trackUserSession,
  getCallStatistics,
};

