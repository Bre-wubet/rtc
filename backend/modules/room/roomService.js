/**
 * Room Service
 * Handles room business logic
 */
import prisma from '../../config/db.js';
import logger from '../../utils/logger.js';
import { generateId } from '../../utils/helpers.js';

/**
 * Create a new room
 */
export const createRoom = async (roomData, creatorId) => {
  try {
    const room = await prisma.room.create({
      data: {
        name: roomData.name,
        type: roomData.type || 'ONE_TO_ONE',
        isPrivate: roomData.isPrivate || false,
        participants: {
          create: {
            userId: creatorId,
            role: 'HOST',
          },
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

    logger.info(`Room created: ${room.id}`);

    return room;
  } catch (error) {
    logger.error('Error creating room:', error);
    throw error;
  }
};

/**
 * Get room by ID
 */
export const getRoomById = async (roomId) => {
  try {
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

    return room;
  } catch (error) {
    logger.error('Error getting room:', error);
    throw error;
  }
};

/**
 * Get user's rooms
 */
export const getUserRooms = async (userId) => {
  try {
    const rooms = await prisma.room.findMany({
      where: {
        participants: {
          some: {
            userId,
            leftAt: null,
          },
        },
      },
      include: {
        participants: {
          include: {
            user: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return rooms;
  } catch (error) {
    logger.error('Error getting user rooms:', error);
    throw error;
  }
};

/**
 * Join room
 */
export const joinRoom = async (roomId, userId) => {
  try {
    // Check if user is already a participant
    const existingParticipant = await prisma.roomParticipant.findFirst({
      where: {
        roomId,
        userId,
      },
    });

    if (existingParticipant) {
      return getRoomById(roomId);
    }

    // Add user as participant
    await prisma.roomParticipant.create({
      data: {
        userId,
        roomId,
        role: 'MEMBER',
      },
    });

    logger.info(`User ${userId} joined room ${roomId}`);

    return getRoomById(roomId);
  } catch (error) {
    logger.error('Error joining room:', error);
    throw error;
  }
};

/**
 * Leave room
 */
export const leaveRoom = async (roomId, userId) => {
  try {
    // Update participant's leftAt timestamp
    await prisma.roomParticipant.updateMany({
      where: {
        roomId,
        userId,
      },
      data: {
        leftAt: new Date(),
      },
    });

    logger.info(`User ${userId} left room ${roomId}`);
  } catch (error) {
    logger.error('Error leaving room:', error);
    throw error;
  }
};

/**
 * Delete room
 */
export const deleteRoom = async (roomId, userId) => {
  try {
    // Verify user is HOST
    const participant = await prisma.roomParticipant.findFirst({
      where: {
        roomId,
        userId,
        role: 'HOST',
      },
    });

    if (!participant) {
      throw new Error('Only room host can delete the room');
    }

    // Delete room (cascade will handle participants and messages)
    await prisma.room.delete({
      where: { id: roomId },
    });

    logger.info(`Room deleted: ${roomId}`);

    return true;
  } catch (error) {
    logger.error('Error deleting room:', error);
    throw error;
  }
};

export default {
  createRoom,
  getRoomById,
  getUserRooms,
  joinRoom,
  leaveRoom,
  deleteRoom,
};

