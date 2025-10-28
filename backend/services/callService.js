/**
 * Call Service
 * Handles call tracking and management
 */
import prisma from '../config/db.js';
import logger from '../utils/logger.js';

/**
 * Start a new call
 * @param {Object} callData - Call data
 * @returns {Object} Created call
 */
export const startCall = async (callData) => {
  try {
    const { callType, roomId, initiatorId, receiverId } = callData;

    const call = await prisma.call.create({
      data: {
        callType: callType || 'VOICE',
        status: 'ONGOING',
        roomId,
        initiatorId,
        receiverId,
        startedAt: new Date(),
      },
      include: {
        initiator: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
          },
        },
        receiver: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
          },
        },
        room: {
          select: {
            id: true,
            name: true,
            type: true,
          },
        },
      },
    });

    logger.info(`Call started: ${call.id}`);
    return call;
  } catch (error) {
    logger.error('Error starting call:', error);
    throw error;
  }
};

/**
 * End a call
 * @param {string} callId - Call ID
 * @param {string} status - Call status (COMPLETED, MISSED, CANCELLED)
 * @returns {Object} Updated call
 */
export const endCall = async (callId, status = 'COMPLETED') => {
  try {
    const call = await prisma.call.findUnique({
      where: { id: callId },
    });

    if (!call) {
      throw new Error('Call not found');
    }

    const endedAt = new Date();
    const duration = Math.floor((endedAt - call.startedAt) / 1000); // Duration in seconds

    const updatedCall = await prisma.call.update({
      where: { id: callId },
      data: {
        status,
        endedAt,
        duration,
      },
      include: {
        initiator: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
          },
        },
        receiver: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
          },
        },
      },
    });

    logger.info(`Call ended: ${callId} (${status})`);
    return updatedCall;
  } catch (error) {
    logger.error('Error ending call:', error);
    throw error;
  }
};

/**
 * Get call by ID
 * @param {string} callId - Call ID
 * @returns {Object} Call details
 */
export const getCallById = async (callId) => {
  try {
    const call = await prisma.call.findUnique({
      where: { id: callId },
      include: {
        initiator: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
          },
        },
        receiver: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
          },
        },
        mediaStreams: true,
      },
    });

    return call;
  } catch (error) {
    logger.error('Error getting call:', error);
    throw error;
  }
};

/**
 * Get user's call history
 * @param {string} userId - User ID
 * @param {Object} options - Query options
 * @returns {Array} List of calls
 */
export const getUserCallHistory = async (userId, options = {}) => {
  try {
    const { limit = 50, skip = 0, status, callType } = options;

    const where = {
      OR: [
        { initiatorId: userId },
        { receiverId: userId },
      ],
    };

    if (status) {
      where.status = status;
    }

    if (callType) {
      where.callType = callType;
    }

    const calls = await prisma.call.findMany({
      where,
      include: {
        initiator: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
          },
        },
        receiver: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { startedAt: 'desc' },
      take: limit,
      skip,
    });

    return calls;
  } catch (error) {
    logger.error('Error getting call history:', error);
    throw error;
  }
};

/**
 * Get ongoing calls for a user
 * @param {string} userId - User ID
 * @returns {Array} List of ongoing calls
 */
export const getOngoingCalls = async (userId) => {
  try {
    const calls = await prisma.call.findMany({
      where: {
        status: 'ONGOING',
        OR: [
          { initiatorId: userId },
          { receiverId: userId },
        ],
      },
      include: {
        initiator: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
          },
        },
        receiver: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
          },
        },
      },
    });

    return calls;
  } catch (error) {
    logger.error('Error getting ongoing calls:', error);
    throw error;
  }
};

/**
 * Update call status
 * @param {string} callId - Call ID
 * @param {string} status - New status
 * @returns {Object} Updated call
 */
export const updateCallStatus = async (callId, status) => {
  try {
    const call = await prisma.call.update({
      where: { id: callId },
      data: { status },
    });

    logger.info(`Call status updated: ${callId} -> ${status}`);
    return call;
  } catch (error) {
    logger.error('Error updating call status:', error);
    throw error;
  }
};

/**
 * Create media stream for a call
 * @param {Object} streamData - Stream data
 * @returns {Object} Created stream
 */
export const createMediaStream = async (streamData) => {
  try {
    const stream = await prisma.mediaStream.create({
      data: streamData,
    });

    logger.info(`Media stream created: ${stream.id}`);
    return stream;
  } catch (error) {
    logger.error('Error creating media stream:', error);
    throw error;
  }
};

export default {
  startCall,
  endCall,
  getCallById,
  getUserCallHistory,
  getOngoingCalls,
  updateCallStatus,
  createMediaStream,
};

