/**
 * Chat Service
 * Handles message persistence and retrieval
 */
import prisma from '../config/db.js';
import logger from '../utils/logger.js';

/**
 * Save message to database
 * @param {Object} messageData - Message data
 * @returns {Object} Saved message
 */
export const saveMessage = async (messageData) => {
  try {
    const message = await prisma.message.create({
      data: {
        content: messageData.content,
        type: messageData.type || 'TEXT',
        senderId: messageData.senderId,
        roomId: messageData.roomId,
      },
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
          },
        },
      },
    });

    return message;
  } catch (error) {
    logger.error('Error saving message:', error);
    throw error;
  }
};

/**
 * Get messages for a room
 * @param {string} roomId - Room ID
 * @param {Object} options - Query options
 * @returns {Array} List of messages
 */
export const getRoomMessages = async (roomId, options = {}) => {
  try {
    const { limit = 50, skip = 0, before } = options;

    const where = { roomId };
    
    if (before) {
      where.sentAt = { lt: new Date(before) };
    }

    const messages = await prisma.message.findMany({
      where,
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { sentAt: 'desc' },
      take: limit,
      skip,
    });

    return messages.reverse(); // Return in chronological order
  } catch (error) {
    logger.error('Error getting room messages:', error);
    throw error;
  }
};

/**
 * Mark message as read
 * @param {string} messageId - Message ID
 * @returns {Object} Updated message
 */
export const markMessageAsRead = async (messageId) => {
  try {
    const message = await prisma.message.update({
      where: { id: messageId },
      data: { readAt: new Date() },
    });

    return message;
  } catch (error) {
    logger.error('Error marking message as read:', error);
    throw error;
  }
};

/**
 * Delete message
 * @param {string} messageId - Message ID
 * @param {string} userId - User ID (for authorization)
 * @returns {Object} Deleted message
 */
export const deleteMessage = async (messageId, userId) => {
  try {
    // Verify ownership
    const message = await prisma.message.findUnique({
      where: { id: messageId },
    });

    if (!message) {
      throw new Error('Message not found');
    }

    if (message.senderId !== userId) {
      throw new Error('Unauthorized');
    }

    // Delete message
    const deletedMessage = await prisma.message.delete({
      where: { id: messageId },
    });

    return deletedMessage;
  } catch (error) {
    logger.error('Error deleting message:', error);
    throw error;
  }
};

export default {
  saveMessage,
  getRoomMessages,
  markMessageAsRead,
  deleteMessage,
};

