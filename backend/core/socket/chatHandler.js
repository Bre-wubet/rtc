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
  // Track typing status
  const typingUsers = new Map();
  
  /**
   * User typing indicator (start typing)
   */
  socket.on(SocketEvents.TYPING_START, async (data) => {
    try {
      const { roomId, userId, username } = data;
      
      if (!roomId) {
        return socket.emit(SocketEvents.ERROR, {
          message: 'Room ID is required',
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
        return socket.emit(SocketEvents.ERROR, {
          message: 'You are not a participant in this room',
        });
      }
      
      // Add user to typing users for this room
      if (!typingUsers.has(roomId)) {
        typingUsers.set(roomId, new Set());
      }
      
      typingUsers.get(roomId).add(socket.userId);
      
      // Broadcast typing indicator to others in the room (not to sender)
      const typingUserObjects = await getTypingUserObjects(roomId, typingUsers.get(roomId));
      socket.to(roomId).emit(SocketEvents.USER_TYPING, {
        roomId,
        userId: socket.userId,
        username: socket.user.username,
        userObjects: typingUserObjects,
      });
      
      logger.debug(`User ${socket.user.username} is typing in room ${roomId}`);
    } catch (error) {
      logger.error('Error handling typing indicator:', error);
    }
  });
  
  /**
   * User stopped typing
   */
  socket.on(SocketEvents.TYPING_STOP, async (data) => {
    try {
      const { roomId, userId } = data;
      
      if (!roomId) {
        return;
      }
      
      // Remove user from typing users for this room
      if (typingUsers.has(roomId)) {
        typingUsers.get(roomId).delete(socket.userId);
        
        // Broadcast updated typing indicator to others in the room
        const typingUserObjects = await getTypingUserObjects(roomId, typingUsers.get(roomId));
        socket.to(roomId).emit(SocketEvents.USER_STOPPED_TYPING, {
          roomId,
          userId: socket.userId,
          userObjects: typingUserObjects,
        });
      }
    } catch (error) {
      logger.error('Error handling stopped typing:', error);
    }
  });
  
  // Helper function to get user objects of typing users
  const getTypingUserObjects = async (roomId, userIds) => {
    if (!userIds || userIds.size === 0) {
      return [];
    }
    
    try {
      const users = await prisma.user.findMany({
        where: {
          id: {
            in: Array.from(userIds),
          },
        },
        select: {
          id: true,
          username: true,
          avatarUrl: true,
        },
      });
      
      return users;
    } catch (error) {
      logger.error('Error getting typing user objects:', error);
      return [];
    }
  };
  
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

      // Format message with proper date serialization
      const formattedMessage = {
        id: message.id,
        content: message.content,
        type: message.type || 'TEXT',
        sentAt: message.sentAt ? new Date(message.sentAt).toISOString() : new Date().toISOString(),
        createdAt: message.createdAt ? new Date(message.createdAt).toISOString() : (message.sentAt ? new Date(message.sentAt).toISOString() : new Date().toISOString()),
        senderId: message.senderId || socket.userId,
        roomId: message.roomId || roomId,
        sender: message.sender || {
          id: socket.user.id,
          username: socket.user.username,
          avatarUrl: socket.user.avatarUrl,
        },
      };

      logger.debug(`[chatHandler] Broadcasting message to room ${roomId} from ${socket.user.username}`);

      // Broadcast to everyone currently in the Socket.IO room
      io.to(roomId).emit(SocketEvents.MESSAGE_RECEIVED, {
        message: formattedMessage,
        roomId: roomId, // Ensure roomId is included at top level
        from: socket.userId,
        username: socket.user.username,
      });

      // Additionally, deliver to all room participants via their personal rooms
      // so users not currently joined to the Socket.IO room (e.g., on another page)
      // still receive the message event/notification.
      try {
        const participants = await prisma.roomParticipant.findMany({
          where: { roomId },
          select: { userId: true },
        });
        for (const p of participants) {
          if (p.userId === socket.userId) continue; // skip sender
          const userRoom = `user:${p.userId}`;
          logger.debug(`[chatHandler] Sending message to user room ${userRoom} for participant ${p.userId}`);
          io.to(userRoom).emit(SocketEvents.MESSAGE_RECEIVED, {
            message: formattedMessage,
            roomId: roomId, // Ensure roomId is included at top level
            from: socket.userId,
            username: socket.user.username,
          });
        }
      } catch (e) {
        logger.warn('Could not fan-out message to participant personal rooms:', e.message);
      }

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
   * Get message history for a room
   */
  socket.on(SocketEvents.GET_MESSAGE_HISTORY, async (data) => {
    try {
      const { roomId, limit = 50, before, after } = data;

      if (!roomId) {
        return socket.emit(SocketEvents.MESSAGE_ERROR, {
          message: 'Room ID is required',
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

      // Build query conditions
      const whereConditions = {
        roomId,
      };

      // Add pagination conditions
      if (before) {
        whereConditions.createdAt = {
          lt: new Date(before),
        };
      } else if (after) {
        whereConditions.createdAt = {
          gt: new Date(after),
        };
      }

      // Get messages with read status
      const messages = await prisma.message.findMany({
        where: whereConditions,
        orderBy: {
          createdAt: before ? 'desc' : 'asc',
        },
        take: Math.min(limit, 100), // Cap at 100 messages
        include: {
          sender: {
            select: {
              id: true,
              username: true,
              avatar: true,
            },
          },
          reads: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                },
              },
            },
          },
        },
      });

      // Format messages for response
      const formattedMessages = messages.map(message => ({
        id: message.id,
        content: message.content,
        contentType: message.type,
        sender: {
          id: message.sender.id,
          username: message.sender.username,
          avatar: message.sender.avatar,
        },
        createdAt: message.createdAt,
        updatedAt: message.updatedAt,
        reads: message.reads.map(read => ({
          userId: read.user.id,
          username: read.user.username,
          readAt: read.readAt,
        })),
      }));

      // Send message history to the requester
      socket.emit(SocketEvents.MESSAGE_HISTORY, {
        roomId,
        messages: formattedMessages,
        hasMore: formattedMessages.length === Math.min(limit, 100),
      });

      logger.debug(`Sent ${formattedMessages.length} messages to ${socket.user.username} for room ${roomId}`);
    } catch (error) {
      logger.error('Error getting message history:', error);
      socket.emit(SocketEvents.MESSAGE_ERROR, {
        message: 'Failed to get message history',
        error: error.message,
      });
    }
  });

  /**
   * Mark message as read
   */
  socket.on(SocketEvents.MESSAGE_READ, async (data) => {
    try {
      const { messageId, roomId } = data;

      if (!messageId) {
        return socket.emit(SocketEvents.MESSAGE_ERROR, {
          message: 'Message ID is required',
        });
      }

      // Check if message exists and user is in the room
      const message = await prisma.message.findUnique({
        where: { id: messageId },
        include: {
          room: {
            include: {
              participants: {
                where: {
                  userId: socket.userId,
                }
              }
            }
          }
        }
      });

      if (!message) {
        return socket.emit(SocketEvents.MESSAGE_ERROR, {
          message: 'Message not found',
        });
      }

      if (message.room.participants.length === 0) {
        return socket.emit(SocketEvents.MESSAGE_ERROR, {
          message: 'You are not a participant in this room',
        });
      }

      // Create or update message read record
      await prisma.messageRead.upsert({
        where: {
          messageId_userId: {
            messageId: messageId,
            userId: socket.userId,
          },
        },
        update: {
          readAt: new Date(),
        },
        create: {
          messageId: messageId,
          userId: socket.userId,
          readAt: new Date(),
        },
      });

      // Get the room ID from the message
      const msgRoomId = message.roomId;

      // Notify other participants in the room that the message was read
      socket.to(msgRoomId).emit(SocketEvents.MESSAGE_READ, {
        messageId,
        userId: socket.userId,
        username: socket.user.username,
        readAt: new Date(),
      });

      logger.debug(`Message ${messageId} marked as read by ${socket.user.username}`);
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

