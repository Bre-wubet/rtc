/**
 * Message Service
 * Handles message business logic
 */
import prisma from '../../config/db.js';
import logger from '../../utils/logger.js';

/**
 * Send message
 */
export const sendMessage = async (messageData) => {
  try {
    const message = await prisma.message.create({
      data: messageData,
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
    logger.error('Error sending message:', error);
    throw error;
  }
};

/**
 * Get messages for a room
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

    return messages.reverse();
  } catch (error) {
    logger.error('Error getting messages:', error);
    throw error;
  }
};

/**
 * Mark message as read
 */
export const markAsRead = async (messageId) => {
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
 */
export const deleteMessage = async (messageId, userId) => {
  try {
    const message = await prisma.message.findUnique({
      where: { id: messageId },
    });

    if (!message) {
      throw new Error('Message not found');
    }

    if (message.senderId !== userId) {
      throw new Error('Unauthorized');
    }

    await prisma.message.delete({
      where: { id: messageId },
    });

    return true;
  } catch (error) {
    logger.error('Error deleting message:', error);
    throw error;
  }
};

/**
 * Get unread message count for user
 */
export const getUnreadCount = async (userId) => {
  try {
    // Get all rooms user is in
    const rooms = await prisma.room.findMany({
      where: {
        participants: {
          some: {
            userId,
            leftAt: null,
          },
        },
      },
      select: { id: true },
    });

    const roomIds = rooms.map((room) => room.id);

    // Count unread messages (not sent by user and not read)
    const unreadCount = await prisma.message.count({
      where: {
        roomId: { in: roomIds },
        senderId: { not: userId },
        readAt: null,
      },
    });

    return unreadCount;
  } catch (error) {
    logger.error('Error getting unread count:', error);
    throw error;
  }
};

/**
 * Get unread messages for a room
 */
export const getUnreadMessages = async (roomId, userId) => {
  try {
    const messages = await prisma.message.findMany({
      where: {
        roomId,
        senderId: { not: userId },
        readAt: null,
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
      orderBy: { sentAt: 'asc' },
    });

    return messages;
  } catch (error) {
    logger.error('Error getting unread messages:', error);
    throw error;
  }
};

/**
 * Mark all messages in room as read
 */
export const markRoomAsRead = async (roomId, userId) => {
  try {
    await prisma.message.updateMany({
      where: {
        roomId,
        senderId: { not: userId },
        readAt: null,
      },
      data: {
        readAt: new Date(),
      },
    });

    return true;
  } catch (error) {
    logger.error('Error marking room as read:', error);
    throw error;
  }
};

export default {
  sendMessage,
  getRoomMessages,
  markAsRead,
  deleteMessage,
  getUnreadCount,
  getUnreadMessages,
  markRoomAsRead,
};

