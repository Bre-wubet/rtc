/**
 * Room Management Handlers
 * Handles room creation, joining, and leaving
 */
import prisma from '../../config/db.js';
import logger from '../../utils/logger.js';
import SocketEvents from './events.js';

/**
 * Setup room management handlers
 */
export const setupRoomHandlers = (io, socket) => {
  /**
   * Create a new room
   */
  socket.on(SocketEvents.CREATE_ROOM, async (data) => {
    try {
      const { name, type, isPrivate, participantIds } = data;
      
      if (!name || !type) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'Room name and type are required',
        });
      }

      // Create room in database
      const room = await prisma.room.create({
        data: {
          name,
          type: type.toUpperCase(),
          isPrivate: isPrivate || false,
          participants: {
            create: [
              {
                userId: socket.userId,
                role: 'HOST',
              },
              // Add other participants if provided
              ...(participantIds || []).map((userId) => ({
                userId,
                role: 'MEMBER',
              })),
            ],
          },
        },
        include: {
          participants: {
            include: {
              user: true,
            },
          },
        },
      });

      // Join Socket.IO room
      socket.join(room.id);

      // Notify all participants
      io.to(room.id).emit(SocketEvents.ROOM_JOINED, {
        room,
        joinedBy: socket.user,
      });

      socket.emit(SocketEvents.CREATE_ROOM, { room });

      logger.info(`Room created: ${room.id} by ${socket.user.username}`);
    } catch (error) {
      logger.error('Error creating room:', error);
      socket.emit(SocketEvents.ROOM_ERROR, {
        message: 'Failed to create room',
        error: error.message,
      });
    }
  });

  /**
   * Join an existing room
   */
  socket.on(SocketEvents.JOIN_ROOM, async (data) => {
    try {
      const { roomId } = data;

      if (!roomId) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'Room ID is required',
        });
      }

      // Check if room exists
      const room = await prisma.room.findUnique({
        where: { id: roomId },
        include: {
          participants: {
            include: {
              user: true,
            },
          },
        },
      });

      if (!room) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'Room not found',
        });
      }

      // Check if user is already a participant
      let participant = room.participants.find(
        (p) => p.userId === socket.userId
      );

      if (!participant) {
        // Add user as participant
        participant = await prisma.roomParticipant.create({
          data: {
            userId: socket.userId,
            roomId: room.id,
            role: 'MEMBER',
          },
          include: {
            user: true,
          },
        });
      }

      // Join Socket.IO room
      socket.join(roomId);

      // Update room with new participant
      const updatedRoom = await prisma.room.findUnique({
        where: { id: roomId },
        include: {
          participants: {
            include: {
              user: true,
            },
          },
        },
      });

      // Notify user
      socket.emit(SocketEvents.ROOM_JOINED, {
        room: updatedRoom,
        joinedBy: socket.user,
      });

      // Notify other participants
      socket.to(roomId).emit(SocketEvents.PARTICIPANT_JOINED, {
        participant,
        room: updatedRoom,
      });

      logger.info(`User ${socket.user.username} joined room ${roomId}`);
    } catch (error) {
      logger.error('Error joining room:', error);
      socket.emit(SocketEvents.ROOM_ERROR, {
        message: 'Failed to join room',
        error: error.message,
      });
    }
  });

  /**
   * Leave a room
   */
  socket.on(SocketEvents.LEAVE_ROOM, async (data) => {
    try {
      const { roomId } = data;

      if (!roomId) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'Room ID is required',
        });
      }

      // Update participant's leftAt timestamp
      const participant = await prisma.roomParticipant.findFirst({
        where: {
          roomId,
          userId: socket.userId,
        },
      });

      if (participant) {
        await prisma.roomParticipant.update({
          where: { id: participant.id },
          data: { leftAt: new Date() },
        });
      }

      // Leave Socket.IO room
      socket.leave(roomId);

      // Notify user
      socket.emit(SocketEvents.ROOM_LEFT, { roomId });

      // Notify other participants
      socket.to(roomId).emit(SocketEvents.PARTICIPANT_LEFT, {
        userId: socket.userId,
        username: socket.user.username,
        roomId,
      });

      logger.info(`User ${socket.user.username} left room ${roomId}`);
    } catch (error) {
      logger.error('Error leaving room:', error);
      socket.emit(SocketEvents.ROOM_ERROR, {
        message: 'Failed to leave room',
        error: error.message,
      });
    }
  });
};

export default {
  setupRoomHandlers,
};

