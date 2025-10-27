/**
 * Chat Handler
 * Handles real-time messaging via Socket.IO
 * Also integrates with WebRTC DataChannel for peer-to-peer chat
 */
import prisma from '../../config/db.js';
import logger from '../../utils/logger.js';
import SocketEvents from './events.js';

/**
 * Setup chat handlers
 */
export const setupChatHandlers = (io, socket) => {
  /**
   * Send message to room
   */
  socket.on(SocketEvents.SEND_MESSAGE, async (data) => {
    try {
      const { roomId, content, type } = data;

      if (!roomId || !content) {
        return socket.emit(SocketEvents.MESSAGE_ERROR, {
          message: 'Room ID and content are required',
        });
      }

      // Check if user is in the room
      const participant = await prisma.roomParticipant.findFirst({
        where: {
          roomId,
          userId: socket.userId,
        },
      });

      if (!participant) {
        return socket.emit(SocketEvents.MESSAGE_ERROR, {
          message: 'You are not a participant in this room',
        });
      }

      // Save message to database
      const message = await prisma.message.create({
        data: {
          content,
          type: type || 'TEXT',
          senderId: socket.userId,
          roomId,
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

      // Broadcast to room
      io.to(roomId).emit(SocketEvents.MESSAGE_RECEIVED, {
        message,
        from: socket.userId,
        username: socket.user.username,
      });

      // Confirm to sender
      socket.emit(SocketEvents.MESSAGE_SENT, {
        messageId: message.id,
        timestamp: message.sentAt,
      });

      logger.debug(`Message sent by ${socket.user.username} in room ${roomId}`);
    } catch (error) {
      logger.error('Error sending message:', error);
      socket.emit(SocketEvents.MESSAGE_ERROR, {
        message: 'Failed to send message',
        error: error.message,
      });
    }
  });

  /**
   * Mark message as read
   */
  socket.on(SocketEvents.MESSAGE_READ, async (data) => {
    try {
      const { messageId } = data;

      if (!messageId) {
        return socket.emit(SocketEvents.MESSAGE_ERROR, {
          message: 'Message ID is required',
        });
      }

      // Update message read status
      await prisma.message.update({
        where: { id: messageId },
        data: { readAt: new Date() },
      });

      logger.debug(`Message ${messageId} marked as read`);
    } catch (error) {
      logger.error('Error marking message as read:', error);
      socket.emit(SocketEvents.MESSAGE_ERROR, {
        message: 'Failed to mark message as read',
        error: error.message,
      });
    }
  });
};

export default {
  setupChatHandlers,
};

