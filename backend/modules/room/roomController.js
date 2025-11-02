/**
 * Room Controller
 * REST API handlers for room management
 */
import roomService from './roomService.js';
import { sendSuccess, sendError } from '../../utils/response.js';

/**
 * Create room
 */
export const createRoom = async (req, res) => {
  try {
    const room = await roomService.createRoom(req.body, req.userId);
    return sendSuccess(res, room, 'Room created successfully', 201);
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Get room by ID
 */
export const getRoom = async (req, res) => {
  try {
    const { roomId } = req.params;
    const room = await roomService.getRoomById(roomId);

    if (!room) {
      return sendError(res, 'Room not found', 404);
    }

    return sendSuccess(res, room, 'Room retrieved successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Get user's rooms
 */
export const getMyRooms = async (req, res) => {
  try {
    const rooms = await roomService.getUserRooms(req.userId);
    return sendSuccess(res, rooms, 'Rooms retrieved successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Join room
 */
export const joinRoom = async (req, res) => {
  try {
    const { roomId } = req.params;
    
    // Validate roomId parameter
    if (!roomId || typeof roomId !== 'string' || roomId.trim() === '') {
      return sendError(res, 'Room ID is required and must be a valid string', 400);
    }

    const room = await roomService.joinRoom(roomId, req.userId);
    
    if (!room) {
      return sendError(res, 'Failed to join room: Room data not available', 500);
    }
    
    return sendSuccess(res, room, 'Joined room successfully');
  } catch (error) {
    // Map common errors to appropriate status codes
    let statusCode = 400;
    if (error.message.includes('not found')) {
      statusCode = 404;
    } else if (error.message.includes('Access denied') || error.message.includes('permission')) {
      statusCode = 403;
    } else if (error.message.includes('Database') || error.message.includes('Prisma')) {
      statusCode = 500;
    }
    
    return sendError(res, error.message || 'Failed to join room', statusCode);
  }
};

/**
 * Leave room
 */
export const leaveRoom = async (req, res) => {
  try {
    const { roomId } = req.params;
    
    // Validate roomId parameter
    if (!roomId || typeof roomId !== 'string' || roomId.trim() === '') {
      return sendError(res, 'Room ID is required and must be a valid string', 400);
    }

    await roomService.leaveRoom(roomId, req.userId);
    return sendSuccess(res, null, 'Left room successfully');
  } catch (error) {
    // Map common errors to appropriate status codes
    let statusCode = 400;
    if (error.message.includes('not found')) {
      statusCode = 404;
    } else if (error.message.includes('Database') || error.message.includes('Prisma')) {
      statusCode = 500;
    }
    
    return sendError(res, error.message || 'Failed to leave room', statusCode);
  }
};

/**
 * Delete room
 */
export const deleteRoom = async (req, res) => {
  try {
    const { roomId } = req.params;
    await roomService.deleteRoom(roomId, req.userId);
    return sendSuccess(res, null, 'Room deleted successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Update participant media state
 */
export const updateParticipantMedia = async (req, res) => {
  try {
    const { roomId } = req.params;
    const { audioOn, videoOn, muted } = req.body;
    
    const participant = await roomService.updateParticipantMedia(
      roomId,
      req.userId,
      { audioOn, videoOn, muted }
    );
    
    return sendSuccess(res, participant, 'Participant media state updated successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Get room participants
 */
export const getRoomParticipants = async (req, res) => {
  try {
    const { roomId } = req.params;
    const participants = await roomService.getRoomParticipants(roomId);
    
    return sendSuccess(res, participants, 'Participants retrieved successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Update room settings
 */
export const updateRoom = async (req, res) => {
  try {
    const { roomId } = req.params;
    
    // Get Socket.IO instance if available for real-time updates
    let io = null;
    try {
      const { getSocketIO } = await import('../../core/socket/index.js');
      io = getSocketIO();
    } catch (socketError) {
      // Non-fatal: socket might not be initialized
      console.debug('Could not get Socket.IO instance for room update:', socketError.message);
    }
    
    const room = await roomService.updateRoom(roomId, req.userId, req.body, io);
    return sendSuccess(res, room, 'Room updated successfully');
  } catch (error) {
    const statusCode = error.message.includes('Only room host') ? 403 : 400;
    return sendError(res, error.message, statusCode);
  }
};

/**
 * Add participants to a room
 */
export const addParticipants = async (req, res) => {
  try {
    const { roomId } = req.params;
    const { participantIds } = req.body;

    if (!participantIds || !Array.isArray(participantIds) || participantIds.length === 0) {
      return sendError(res, 'participantIds array is required', 400);
    }

    const result = await roomService.addParticipants(roomId, req.userId, participantIds);
    
    // Emit socket events for real-time updates and invitations
    try {
      const { getSocketIO } = await import('../../core/socket/index.js');
      const { SocketEvents } = await import('../../core/socket/events.js');
      const io = getSocketIO();
      const prisma = (await import('../../config/db.js')).default;
      
      // Get user information (the person who added participants)
      const addedByUser = await prisma.user.findUnique({
        where: { id: req.userId },
        select: {
          id: true,
          username: true,
          avatarUrl: true,
        },
      });

      // Get room information
      const roomData = await prisma.room.findUnique({
        where: { id: roomId },
        select: {
          id: true,
          name: true,
          type: true,
          description: true,
        },
      });

      // Get details of newly added participants
      const newParticipants = await prisma.roomParticipant.findMany({
        where: {
          roomId,
          userId: { in: result.added },
        },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              avatarUrl: true,
            },
          },
        },
      });

      // Notify existing participants in the room about the new additions
      if (newParticipants.length > 0) {
        io.to(roomId).emit(SocketEvents.PARTICIPANTS_ADDED, {
          roomId,
          addedBy: addedByUser?.username || 'Unknown',
          participants: newParticipants.map(p => ({
            id: p.user.id,
            username: p.user.username,
            role: p.role,
          })),
        });

        // Send invitation notifications to newly added participants
        for (const newParticipant of newParticipants) {
          const userRoom = `user:${newParticipant.userId}`;
          io.to(userRoom).emit(SocketEvents.ROOM_INVITATION, {
            room: roomData,
            invitedBy: {
              id: addedByUser?.id,
              username: addedByUser?.username,
              avatarUrl: addedByUser?.avatarUrl,
            },
          });
        }
      }
    } catch (socketError) {
      // Non-fatal: socket might not be initialized, but log it
      console.warn('Could not emit socket events for participant addition:', socketError.message);
    }

    return sendSuccess(res, result, `Added ${result.added.length} participant(s) to room`);
  } catch (error) {
    const statusCode = error.message.includes('Only room host') ? 403 : 
                      error.message.includes('not found') ? 404 : 400;
    return sendError(res, error.message, statusCode);
  }
};

/**
 * Remove a participant from a room
 */
export const removeParticipant = async (req, res) => {
  try {
    const { roomId, participantId } = req.params;
    
    if (!participantId) {
      return sendError(res, 'Participant ID is required', 400);
    }

    await roomService.removeParticipant(roomId, req.userId, participantId);
    return sendSuccess(res, null, 'Participant removed successfully');
  } catch (error) {
    const statusCode = error.message.includes('not a participant') ? 404 :
                      error.message.includes('must be a host') ? 403 : 400;
    return sendError(res, error.message, statusCode);
  }
};

/**
 * Bulk delete rooms
 */
export const bulkDeleteRooms = async (req, res) => {
  try {
    const { roomIds } = req.body;

    if (!roomIds || !Array.isArray(roomIds) || roomIds.length === 0) {
      return sendError(res, 'roomIds array is required', 400);
    }

    const result = await roomService.bulkDeleteRooms(roomIds, req.userId);
    
    if (result.failed.length > 0) {
      return res.status(207).json({
        success: true,
        data: result,
        message: `Deleted ${result.deleted.length} room(s), ${result.failed.length} failed`,
      });
    }

    return sendSuccess(res, result, `Successfully deleted ${result.deleted.length} room(s)`);
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

export default {
  createRoom,
  getRoom,
  getMyRooms,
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

