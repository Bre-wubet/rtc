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

    // Build participants array - ALWAYS set creator as HOST
    const participants = [
      {
        userId: creatorId,
        role: 'HOST',
        joinedAt: new Date(),
        leftAt: null,
        muted: false,
        videoOn: false,
        audioOn: false,
      },
      // Add other participants if provided
      ...otherParticipantIds.map((userId) => ({
        userId,
        role: 'MEMBER',
        joinedAt: new Date(),
        leftAt: null,
        muted: false,
        videoOn: false,
        audioOn: false,
      })),
    ];

    // Generate room name for ONE_TO_ONE rooms if not provided
    let roomName = roomData.name;
    if (!roomName && roomData.type === 'ONE_TO_ONE' && otherParticipantIds.length === 1) {
      // For 1:1 rooms, fetch the other participant's name to generate a room name
      try {
        const otherUser = await prisma.user.findUnique({
          where: { id: otherParticipantIds[0] },
          select: { username: true },
        });
        if (otherUser?.username) {
          // Name will be generated on frontend, but we can set it here too
          // For now, leave as null - frontend will display participant name
        }
      } catch (err) {
        logger.warn(`Could not fetch other user for room name generation: ${err.message}`);
      }
    }

    const room = await prisma.room.create({
      data: {
        name: roomName || null,
        description: roomData.description || null,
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
                status: true,
                lastSeen: true,
              },
            },
          },
          orderBy: { joinedAt: 'asc' },
        },
      },
    });

    // Format room to match frontend expectations
    const formattedRoom = {
      ...room,
      participants: room.participants.map((p) => ({
        id: p.id,
        userId: p.userId,
        user: p.user,
        username: p.user?.username,
        name: p.user?.username,
        avatarUrl: p.user?.avatarUrl,
        avatar: p.user?.avatarUrl,
        role: p.role,
        joinedAt: p.joinedAt,
        leftAt: p.leftAt,
        muted: p.muted,
        videoOn: p.videoOn,
        audioOn: p.audioOn,
        status: p.user?.status || 'OFFLINE',
      })),
    };

    // Verify HOST was set correctly - CRITICAL CHECK
    const hostParticipant = formattedRoom.participants.find(p => p.role === 'HOST');
    if (!hostParticipant) {
      logger.error(`ERROR: Room ${formattedRoom.id} created but NO HOST found! Participants:`, 
        formattedRoom.participants.map(p => ({ userId: p.userId, role: p.role }))
      );
      throw new Error('Failed to set creator as HOST - room creation invalid: no HOST found');
    }
    
    if (hostParticipant.userId !== creatorId) {
      logger.error(`ERROR: Room ${formattedRoom.id} created but creator ${creatorId} is not HOST! HOST is: ${hostParticipant.userId}`);
      throw new Error(`Failed to set creator as HOST - room creation invalid: wrong user is HOST`);
    }
    
    // Verify all participants have valid roles
    const participantsWithoutRole = formattedRoom.participants.filter(p => !p.role);
    if (participantsWithoutRole.length > 0) {
      logger.error(`ERROR: Room ${formattedRoom.id} has participants without roles:`, participantsWithoutRole);
    }
    
    logger.info(`✅ Room created: ${formattedRoom.id} with ${participants.length} participants (creator ${creatorId} as HOST + ${otherParticipantIds.length} others as MEMBER). HOST verified: ${hostParticipant.userId}`);

    return formattedRoom;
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
                status: true,
                lastSeen: true,
              },
            },
          },
          orderBy: { joinedAt: 'asc' },
        },
      },
    });

    if (!room) {
      throw new Error(`Room not found: ${roomId}`);
    }

    // Format room to match frontend expectations
    return {
      ...room,
      participants: room.participants.map((p) => ({
        id: p.id,
        userId: p.userId,
        user: p.user,
        username: p.user?.username,
        name: p.user?.username,
        avatarUrl: p.user?.avatarUrl,
        avatar: p.user?.avatarUrl,
        role: p.role,
        joinedAt: p.joinedAt,
        leftAt: p.leftAt,
        muted: p.muted,
        videoOn: p.videoOn,
        audioOn: p.audioOn,
        status: p.user?.status || 'OFFLINE',
      })),
    };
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
            user: {
              select: {
                id: true,
                username: true,
                avatarUrl: true,
                email: true,
                status: true,
                lastSeen: true,
              },
            },
          },
          orderBy: { joinedAt: 'asc' },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    // Format rooms to match frontend expectations
    const formattedRooms = rooms.map((room) => {
      // Ensure role is always included and properly formatted
      const formattedParticipants = room.participants.map((p) => {
        // Verify role exists - if not, log warning (roles should always be set during creation)
        if (!p.role) {
          logger.warn(`Participant ${p.id} in room ${room.id} has no role assigned`);
        }
        
        return {
          id: p.id,
          userId: p.userId,
          user: p.user,
          username: p.user?.username,
          name: p.user?.username,
          avatarUrl: p.user?.avatarUrl,
          avatar: p.user?.avatarUrl,
          role: p.role || 'MEMBER', // Default to MEMBER if missing (shouldn't happen)
          joinedAt: p.joinedAt,
          leftAt: p.leftAt,
          muted: p.muted ?? false,
          videoOn: p.videoOn ?? false,
          audioOn: p.audioOn ?? false,
          status: p.user?.status || 'OFFLINE',
        };
      });
      
      // Log warning if no active HOST found
      const activeParticipants = formattedParticipants.filter(p => !p.leftAt);
      const hasHost = activeParticipants.some(p => p.role === 'HOST');
      if (!hasHost && activeParticipants.length > 0) {
        logger.warn(`Room ${room.id} has no active HOST! Active participants:`, 
          activeParticipants.map(p => ({ userId: p.userId, role: p.role, leftAt: p.leftAt }))
        );
      }
      
      return {
        ...room,
        participants: formattedParticipants,
      };
    });
    
    return formattedRooms;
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
      // IMPORTANT: Preserve original role (especially if they were HOST)
      if (existingParticipant.leftAt) {
        await prisma.roomParticipant.update({
          where: { id: existingParticipant.id },
          data: { 
            leftAt: null, 
            joinedAt: new Date(),
            // Preserve original role - don't change HOST to MEMBER
          },
        });
        logger.info(`User ${userId} rejoined room ${roomId} with preserved role: ${existingParticipant.role}`);
      } else {
        logger.debug(`User ${userId} already a participant in room ${roomId} with role: ${existingParticipant.role}`);
      }
      
      // Return updated room
      return getRoomById(roomId);
    }

    // Add user as participant (always as MEMBER, not HOST - HOST is only set during room creation)
    try {
      await prisma.roomParticipant.create({
        data: {
          userId,
          roomId,
          role: 'MEMBER', // New joiners are always MEMBER, never HOST
          joinedAt: new Date(),
          leftAt: null,
          muted: false,
          videoOn: false,
          audioOn: false,
        },
      });
      logger.info(`User ${userId} added as participant to room ${roomId} with role MEMBER`);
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

/**
 * Update room settings
 */
export const updateRoom = async (roomId, userId, updates, io = null) => {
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
      throw new Error('Only room host can update the room');
    }

    // Only allow certain fields to be updated
    const allowedUpdates = {};
    if (updates.name !== undefined) allowedUpdates.name = updates.name;
    if (updates.description !== undefined) allowedUpdates.description = updates.description;
    if (updates.isPrivate !== undefined) allowedUpdates.isPrivate = updates.isPrivate;
    if (updates.avatar !== undefined) allowedUpdates.avatar = updates.avatar;

    // Ensure updatedAt is updated
    allowedUpdates.updatedAt = new Date();

    const updatedRoom = await prisma.room.update({
      where: { id: roomId },
      data: allowedUpdates,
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
                status: true,
                lastSeen: true,
              },
            },
          },
        },
      },
    });

    logger.info(`Room ${roomId} updated by user ${userId}`);
    
    // Format room to match frontend expectations
    const formattedRoom = {
      ...updatedRoom,
      participants: updatedRoom.participants.map((p) => ({
        id: p.id,
        userId: p.userId,
        user: p.user,
        username: p.user?.username,
        name: p.user?.username,
        avatarUrl: p.user?.avatarUrl,
        avatar: p.user?.avatarUrl,
        role: p.role,
        joinedAt: p.joinedAt,
        leftAt: p.leftAt,
        muted: p.muted,
        videoOn: p.videoOn,
        audioOn: p.audioOn,
        status: p.user?.status || 'OFFLINE',
      })),
    };
    
    // Emit socket event if io is provided
    if (io) {
      try {
        const SocketEvents = (await import('../../core/socket/events.js')).default;
        io.to(roomId).emit(SocketEvents.ROOM_UPDATED, {
          room: formattedRoom,
          roomId: formattedRoom.id,
          updatedBy: userId,
        });
        logger.debug(`Room update event emitted for room ${roomId}`);
      } catch (socketError) {
        logger.warn('Could not emit room update event:', socketError.message);
      }
    }
    
    return formattedRoom;
  } catch (error) {
    logger.error('Error updating room:', error);
    throw error;
  }
};

/**
 * Add participants to a room
 */
export const addParticipants = async (roomId, userId, participantIds) => {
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
      throw new Error('Only room host can add participants');
    }

    // Check if room is a group chat
    const room = await prisma.room.findUnique({
      where: { id: roomId },
      select: { type: true },
    });

    if (!room) {
      throw new Error('Room not found');
    }

    if (room.type !== 'MANY_TO_MANY' && room.type !== 'ONE_TO_MANY') {
      throw new Error('Only group chats can have participants added');
    }

    const addedParticipants = [];
    const skippedParticipants = [];

    for (const participantUserId of participantIds) {
      // Check if user is already a participant
      const existingParticipant = await prisma.roomParticipant.findFirst({
        where: {
          roomId,
          userId: participantUserId,
        },
      });

      if (existingParticipant) {
        // If they left, rejoin them
        if (existingParticipant.leftAt) {
          await prisma.roomParticipant.update({
            where: { id: existingParticipant.id },
            data: { leftAt: null, joinedAt: new Date() },
          });
          addedParticipants.push(participantUserId);
        } else {
          skippedParticipants.push(participantUserId);
        }
      } else {
        // Add new participant
        await prisma.roomParticipant.create({
          data: {
            roomId,
            userId: participantUserId,
            role: 'MEMBER',
            joinedAt: new Date(),
            leftAt: null,
          },
        });
        addedParticipants.push(participantUserId);
      }
    }

    logger.info(`Added ${addedParticipants.length} participants to room ${roomId}, skipped ${skippedParticipants.length} existing`);

    return {
      added: addedParticipants,
      skipped: skippedParticipants,
      room: await getRoomById(roomId),
    };
  } catch (error) {
    logger.error('Error adding participants:', error);
    throw error;
  }
};

/**
 * Remove a participant from a room
 */
export const removeParticipant = async (roomId, requesterUserId, targetUserId) => {
  try {
    // Get room and verify requester permissions
    const room = await prisma.room.findUnique({
      where: { id: roomId },
      include: {
        participants: {
          where: { leftAt: null },
        },
      },
    });

    if (!room) {
      throw new Error('Room not found');
    }

    const requesterParticipant = room.participants.find(p => p.userId === requesterUserId);
    if (!requesterParticipant) {
      throw new Error('You are not a participant in this room');
    }

    const isHost = requesterParticipant.role === 'HOST';
    const isSelf = requesterUserId === targetUserId;

    if (!isHost && !isSelf) {
      throw new Error('You must be a host or removing yourself to remove a participant');
    }

    // Find target participant
    const targetParticipant = await prisma.roomParticipant.findFirst({
      where: {
        roomId,
        userId: targetUserId,
        leftAt: null,
      },
    });

    if (!targetParticipant) {
      throw new Error('User is not an active participant in this room');
    }

    // Prevent removing the last HOST
    if (targetParticipant.role === 'HOST') {
      const hostCount = room.participants.filter(p => p.role === 'HOST' && p.leftAt === null).length;
      if (hostCount === 1) {
        throw new Error('Cannot remove the last host from the room');
      }
    }

    // Update participant's leftAt timestamp
    await prisma.roomParticipant.update({
      where: { id: targetParticipant.id },
      data: {
        leftAt: new Date(),
      },
    });

    logger.info(`User ${targetUserId} removed from room ${roomId} by ${requesterUserId}`);
    return true;
  } catch (error) {
    logger.error('Error removing participant:', error);
    throw error;
  }
};

/**
 * Bulk delete rooms (only rooms where user is HOST)
 */
export const bulkDeleteRooms = async (roomIds, userId) => {
  try {
    if (!Array.isArray(roomIds) || roomIds.length === 0) {
      throw new Error('Room IDs array is required');
    }

    const results = {
      deleted: [],
      failed: [],
    };

    for (const roomId of roomIds) {
      try {
        await deleteRoom(roomId, userId);
        results.deleted.push(roomId);
      } catch (error) {
        results.failed.push({
          roomId,
          error: error.message,
        });
      }
    }

    logger.info(`Bulk delete: ${results.deleted.length} deleted, ${results.failed.length} failed`);
    return results;
  } catch (error) {
    logger.error('Error in bulk delete:', error);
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
  updateRoom,
  updateParticipantMedia,
  getRoomParticipants,
  addParticipants,
  removeParticipant,
  bulkDeleteRooms,
};

