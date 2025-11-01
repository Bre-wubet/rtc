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
    // Extract participantIds (can be array of user IDs to add to the room)
    const participantIds = roomData.participantIds || [];
    
    // Filter out the creator from participantIds (they'll be added as HOST)
    const otherParticipantIds = participantIds.filter(id => id !== creatorId);

    // Build participants array
    const participants = [
      {
        userId: creatorId,
        role: 'HOST',
      },
      // Add other participants if provided
      ...otherParticipantIds.map((userId) => ({
        userId,
        role: 'MEMBER',
      })),
    ];

    const room = await prisma.room.create({
      data: {
        name: roomData.name,
        type: roomData.type || 'ONE_TO_ONE',
        isPrivate: roomData.isPrivate || false,
        participants: {
          create: participants,
        },
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                avatarUrl: true,
                email: true,
              },
            },
          },
        },
      },
    });

    logger.info(`Room created: ${room.id} with ${participants.length} participants (creator + ${otherParticipantIds.length} others)`);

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
    if (!roomId || typeof roomId !== 'string' || roomId.trim() === '') {
      throw new Error('Room ID is required and must be a valid string');
    }

    const room = await prisma.room.findUnique({
      where: { id: roomId },
      include: {
        participants: {
          where: {
            leftAt: null, // Only active participants
          },
          include: {
            user: {
              select: {
                id: true,
                username: true,
                avatarUrl: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!room) {
      throw new Error(`Room not found: ${roomId}`);
    }

    return room;
  } catch (error) {
    logger.error(`Error getting room ${roomId}:`, {
      error: error.message,
      stack: error.stack,
    });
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
        participants: { some: { userId } },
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
    // Validate inputs
    if (!roomId || typeof roomId !== 'string' || roomId.trim() === '') {
      throw new Error('Room ID is required and must be a valid string');
    }

    if (!userId || typeof userId !== 'string' || userId.trim() === '') {
      throw new Error('User ID is required and must be a valid string');
    }

    // Check if room exists
    const room = await prisma.room.findUnique({
      where: { id: roomId },
      include: {
        participants: {
          where: { leftAt: null },
          include: {
            user: {
              select: {
                id: true,
                username: true,
                avatarUrl: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!room) {
      throw new Error(`Room not found: ${roomId}`);
    }

    // Check room access for private rooms
    if (room.isPrivate) {
      // Check if user is an active participant
      const isActiveParticipant = room.participants.some(p => p.userId === userId);
      
      // Check if user is ANY participant (including those who left)
      const isAnyParticipant = await prisma.roomParticipant.findFirst({
        where: {
          roomId,
          userId,
        },
      });
      
      // For ONE_TO_ONE rooms, allow the second participant to join
      // (ONE_TO_ONE rooms are meant for exactly 2 people)
      let canJoin = isActiveParticipant || isAnyParticipant;
      
      if (!canJoin && room.type === 'ONE_TO_ONE') {
        // For ONE_TO_ONE rooms, if there's only one active participant,
        // allow a second person to join (they're the intended other party)
        const activeParticipants = room.participants || [];
        if (activeParticipants.length === 1) {
          logger.debug(`ONE_TO_ONE room ${roomId} has only one participant, allowing ${userId} to join as the second participant`);
          canJoin = true;
        } else if (activeParticipants.length === 0) {
          // Room has no active participants, allow join
          logger.debug(`ONE_TO_ONE room ${roomId} has no active participants, allowing ${userId} to join`);
          canJoin = true;
        }
      }
      
      if (!canJoin) {
        logger.warn(`Access denied: User ${userId} attempted to join private room ${roomId}`);
        throw new Error(`Access denied: Room ${roomId} is private`);
      }
    }

    // Check if user is already a participant
    const existingParticipant = await prisma.roomParticipant.findFirst({
      where: {
        roomId,
        userId,
      },
    });

    if (existingParticipant) {
      // If participant exists but has leftAt set, clear it (rejoining)
      if (existingParticipant.leftAt) {
        await prisma.roomParticipant.update({
          where: { id: existingParticipant.id },
          data: { leftAt: null, joinedAt: new Date() },
        });
        logger.info(`User ${userId} rejoined room ${roomId}`);
      } else {
        logger.debug(`User ${userId} already a participant in room ${roomId}`);
      }
      
      // Return updated room
      return getRoomById(roomId);
    }

    // Add user as participant
    try {
      await prisma.roomParticipant.create({
        data: {
          userId,
          roomId,
          role: 'MEMBER',
          joinedAt: new Date(),
          leftAt: null,
        },
      });
      logger.info(`User ${userId} added as participant to room ${roomId}`);
    } catch (createError) {
      // Handle race condition: if participant was created between check and create
      if (createError.code === 'P2002') {
        logger.debug(`Participant already exists (race condition) for user ${userId} in room ${roomId}`);
        // Return room anyway
        return getRoomById(roomId);
      }
      throw createError;
    }

    return getRoomById(roomId);
  } catch (error) {
    logger.error(`Error joining room ${roomId} for user ${userId}:`, {
      error: error.message,
      stack: error.stack,
    });
    throw error;
  }
};

/**
 * Leave room
 */
export const leaveRoom = async (roomId, userId) => {
  try {
    // Validate inputs
    if (!roomId || typeof roomId !== 'string' || roomId.trim() === '') {
      throw new Error('Room ID is required and must be a valid string');
    }

    if (!userId || typeof userId !== 'string' || userId.trim() === '') {
      throw new Error('User ID is required and must be a valid string');
    }

    // Check if participant exists
    const participant = await prisma.roomParticipant.findFirst({
      where: {
        roomId,
        userId,
        leftAt: null, // Only update if not already left
      },
    });

    if (!participant) {
      logger.debug(`User ${userId} is not an active participant in room ${roomId}`);
      // Don't throw error - user may have already left
      return;
    }

    // Update participant's leftAt timestamp
    await prisma.roomParticipant.update({
      where: { id: participant.id },
      data: {
        leftAt: new Date(),
      },
    });

    logger.info(`User ${userId} left room ${roomId}`);
  } catch (error) {
    logger.error(`Error leaving room ${roomId} for user ${userId}:`, {
      error: error.message,
      stack: error.stack,
    });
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

    // Manually cascade delete dependent data to satisfy FK constraints
    await prisma.$transaction(async (tx) => {
      // Delete media streams related to calls in this room
      const calls = await tx.call.findMany({
        where: { roomId },
        select: { id: true },
      });
      const callIds = calls.map((c) => c.id);
      if (callIds.length > 0) {
        await tx.mediaStream.deleteMany({ where: { callId: { in: callIds } } });
      }

      // Delete calls in this room
      await tx.call.deleteMany({ where: { roomId } });

      // Delete messages in this room (MessageRead will cascade from Message)
      await tx.message.deleteMany({ where: { roomId } });

      // Delete participants in this room
      await tx.roomParticipant.deleteMany({ where: { roomId } });

      // Finally delete the room
      await tx.room.delete({ where: { id: roomId } });
    });

    logger.info(`Room deleted: ${roomId}`);

    return true;
  } catch (error) {
    logger.error('Error deleting room:', error);
    throw error;
  }
};

/**
 * Update participant media state
 */
export const updateParticipantMedia = async (roomId, userId, mediaState) => {
  try {
    const { audioOn, videoOn, muted } = mediaState;
    
    // Find the participant
    const participant = await prisma.roomParticipant.findFirst({
      where: {
        roomId,
        userId,
        leftAt: null,
      },
    });

    if (!participant) {
      throw new Error('Participant not found in room');
    }

    // Update media state
    const updatedParticipant = await prisma.roomParticipant.update({
      where: { id: participant.id },
      data: {
        audioOn: audioOn !== undefined ? audioOn : participant.audioOn,
        videoOn: videoOn !== undefined ? videoOn : participant.videoOn,
        muted: muted !== undefined ? muted : participant.muted,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
            status: true,
          },
        },
      },
    });

    logger.debug(`Updated media state for user ${userId} in room ${roomId}`);

    return updatedParticipant;
  } catch (error) {
    logger.error('Error updating participant media state:', error);
    throw error;
  }
};

/**
 * Get room participants
 */
export const getRoomParticipants = async (roomId) => {
  try {
    const participants = await prisma.roomParticipant.findMany({
      where: {
        roomId,
        leftAt: null,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
            status: true,
            lastSeen: true,
          },
        },
      },
      orderBy: { joinedAt: 'asc' },
    });

    return participants;
  } catch (error) {
    logger.error('Error getting room participants:', error);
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
  updateParticipantMedia,
  getRoomParticipants,
};

