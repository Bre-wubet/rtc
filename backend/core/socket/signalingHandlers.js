/**
 * WebRTC Signaling Handlers
 * Handles offer/answer/ICE candidate exchange
 */
import prisma from '../../config/db.js';
import logger from '../../utils/logger.js';
import SocketEvents from './events.js';

/**
 * Setup WebRTC signaling handlers
 */
export const setupSignalingHandlers = (io, socket) => {
  /**
   * Handle WebRTC offer
   */
  socket.on(SocketEvents.OFFER, async (data) => {
    try {
      const { roomId, offer, targetUserId } = data;

      // Validate required fields
      if (!roomId || typeof roomId !== 'string' || roomId.trim() === '') {
        logger.warn(`Invalid room ID in OFFER from ${socket.user?.username}: ${roomId}`);
        return socket.emit(SocketEvents.SIGNALING_ERROR, {
          message: 'Room ID is required and must be a valid string',
          roomId: roomId || null,
        });
      }

      if (!offer || typeof offer !== 'object') {
        logger.warn(`Invalid offer object in OFFER from ${socket.user?.username}`);
        return socket.emit(SocketEvents.SIGNALING_ERROR, {
          message: 'Valid offer object is required',
          roomId,
        });
      }

      // Validate offer structure
      if (!offer.type || !offer.sdp) {
        logger.warn(`Invalid offer structure from ${socket.user?.username}: missing type or sdp`);
        return socket.emit(SocketEvents.SIGNALING_ERROR, {
          message: 'Offer must contain type and sdp fields',
          roomId,
        });
      }

      // Check if user is in the room (optional validation, but good for security)
      try {
        const room = await prisma.room.findUnique({
          where: { id: roomId },
          include: {
            participants: {
              where: {
                userId: socket.userId,
                leftAt: null,
              },
            },
          },
        });

        if (!room) {
          logger.warn(`User ${socket.user?.username} attempted to send offer to non-existent room ${roomId}`);
          return socket.emit(SocketEvents.SIGNALING_ERROR, {
            message: 'Room not found',
            roomId,
          });
        }

        // If targetUserId is specified, validate target is in room
        if (targetUserId) {
          const targetInRoom = room.participants.some(p => p.userId === targetUserId) ||
                               await prisma.roomParticipant.findFirst({
                                 where: {
                                   roomId,
                                   userId: targetUserId,
                                   leftAt: null,
                                 },
                               });
          
          if (!targetInRoom) {
            logger.warn(`Target user ${targetUserId} not found in room ${roomId}`);
            // Still allow the offer to be sent, but log it
          }
        }
      } catch (dbError) {
        logger.warn(`Database error while validating room for OFFER:`, dbError.message);
        // Continue with offer sending even if validation fails
      }

      // If target is specified, send to specific user
      if (targetUserId && typeof targetUserId === 'string') {
        const targetRoom = `user:${targetUserId}`;
        io.to(targetRoom).emit(SocketEvents.OFFER, {
          from: socket.userId,
          userId: socket.userId,
          username: socket.user.username,
          offer,
          roomId,
        });
        logger.debug(`Offer sent from ${socket.user.username} (${socket.userId}) to user ${targetUserId} in room ${roomId}`);
      } else {
        // Broadcast to all in room except sender
        socket.to(roomId).emit(SocketEvents.OFFER, {
          from: socket.userId,
          userId: socket.userId,
          username: socket.user.username,
          offer,
          roomId,
        });
        logger.debug(`Offer broadcast from ${socket.user.username} (${socket.userId}) to room ${roomId}`);
      }
    } catch (error) {
      logger.error(`Error handling offer from ${socket.user?.username}:`, {
        error: error.message,
        stack: error.stack,
        roomId: data?.roomId,
      });
      socket.emit(SocketEvents.SIGNALING_ERROR, {
        message: 'Failed to send offer',
        error: error.message || 'Unknown error occurred',
        roomId: data?.roomId,
      });
    }
  });

  /**
   * Handle WebRTC answer
   */
  socket.on(SocketEvents.ANSWER, async (data) => {
    try {
      const { roomId, answer, targetUserId } = data;

      // Validate required fields
      if (!roomId || typeof roomId !== 'string' || roomId.trim() === '') {
        logger.warn(`Invalid room ID in ANSWER from ${socket.user?.username}: ${roomId}`);
        return socket.emit(SocketEvents.SIGNALING_ERROR, {
          message: 'Room ID is required and must be a valid string',
          roomId: roomId || null,
        });
      }

      if (!answer || typeof answer !== 'object') {
        logger.warn(`Invalid answer object in ANSWER from ${socket.user?.username}`);
        return socket.emit(SocketEvents.SIGNALING_ERROR, {
          message: 'Valid answer object is required',
          roomId,
        });
      }

      // Validate answer structure
      if (!answer.type || !answer.sdp) {
        logger.warn(`Invalid answer structure from ${socket.user?.username}: missing type or sdp`);
        return socket.emit(SocketEvents.SIGNALING_ERROR, {
          message: 'Answer must contain type and sdp fields',
          roomId,
        });
      }

      // If target is specified, send to specific user
      if (targetUserId && typeof targetUserId === 'string') {
        const targetRoom = `user:${targetUserId}`;
        io.to(targetRoom).emit(SocketEvents.ANSWER, {
          from: socket.userId,
          userId: socket.userId,
          username: socket.user.username,
          answer,
          roomId,
        });
        logger.debug(`Answer sent from ${socket.user.username} (${socket.userId}) to user ${targetUserId} in room ${roomId}`);
      } else {
        // Broadcast to all in room except sender
        socket.to(roomId).emit(SocketEvents.ANSWER, {
          from: socket.userId,
          userId: socket.userId,
          username: socket.user.username,
          answer,
          roomId,
        });
        logger.debug(`Answer broadcast from ${socket.user.username} (${socket.userId}) to room ${roomId}`);
      }
    } catch (error) {
      logger.error(`Error handling answer from ${socket.user?.username}:`, {
        error: error.message,
        stack: error.stack,
        roomId: data?.roomId,
      });
      socket.emit(SocketEvents.SIGNALING_ERROR, {
        message: 'Failed to send answer',
        error: error.message || 'Unknown error occurred',
        roomId: data?.roomId,
      });
    }
  });

  /**
   * Handle ICE candidate
   */
  socket.on(SocketEvents.ICE_CANDIDATE, (data) => {
    try {
      const { roomId, candidate, targetUserId } = data;

      // Validate required fields
      if (!roomId || typeof roomId !== 'string' || roomId.trim() === '') {
        logger.warn(`Invalid room ID in ICE_CANDIDATE from ${socket.user?.username}: ${roomId}`);
        return socket.emit(SocketEvents.SIGNALING_ERROR, {
          message: 'Room ID is required and must be a valid string',
          roomId: roomId || null,
        });
      }

      if (!candidate || typeof candidate !== 'object') {
        logger.warn(`Invalid candidate object in ICE_CANDIDATE from ${socket.user?.username}`);
        return socket.emit(SocketEvents.SIGNALING_ERROR, {
          message: 'Valid candidate object is required',
          roomId,
        });
      }

      // Validate candidate structure
      if (!candidate.candidate && !candidate.sdpMLineIndex !== undefined && !candidate.sdpMid) {
        logger.warn(`Invalid candidate structure from ${socket.user?.username}`);
        // Don't fail completely, but log warning
      }

      // If target is specified, send to specific user
      if (targetUserId && typeof targetUserId === 'string') {
        const targetRoom = `user:${targetUserId}`;
        io.to(targetRoom).emit(SocketEvents.ICE_CANDIDATE, {
          from: socket.userId,
          userId: socket.userId,
          username: socket.user.username,
          candidate,
          roomId,
        });
        logger.debug(`ICE candidate sent from ${socket.user.username} (${socket.userId}) to user ${targetUserId} in room ${roomId}`);
      } else {
        // Broadcast to all in room except sender
        socket.to(roomId).emit(SocketEvents.ICE_CANDIDATE, {
          from: socket.userId,
          userId: socket.userId,
          username: socket.user.username,
          candidate,
          roomId,
        });
        logger.debug(`ICE candidate broadcast from ${socket.user.username} (${socket.userId}) to room ${roomId}`);
      }
    } catch (error) {
      logger.error(`Error handling ICE candidate from ${socket.user?.username}:`, {
        error: error.message,
        stack: error.stack,
        roomId: data?.roomId,
      });
      socket.emit(SocketEvents.SIGNALING_ERROR, {
        message: 'Failed to send ICE candidate',
        error: error.message || 'Unknown error occurred',
        roomId: data?.roomId,
      });
    }
  });

  /**
   * Handle media state changes (mute/unmute)
   */
  socket.on(SocketEvents.MEDIA_TOGGLE, async (data) => {
    try {
      const { roomId, audioOn, videoOn } = data;

      // Validate room ID
      if (!roomId || typeof roomId !== 'string' || roomId.trim() === '') {
        logger.warn(`Invalid room ID in MEDIA_TOGGLE from ${socket.user?.username}: ${roomId}`);
        return socket.emit(SocketEvents.SIGNALING_ERROR, {
          message: 'Room ID is required and must be a valid string',
          roomId: roomId || null,
        });
      }

      // Validate boolean values
      const audioState = audioOn !== undefined ? Boolean(audioOn) : undefined;
      const videoState = videoOn !== undefined ? Boolean(videoOn) : undefined;

      // Update participant state in database (non-blocking)
      try {
        const participant = await prisma.roomParticipant.findFirst({
          where: {
            roomId,
            userId: socket.userId,
            leftAt: null, // Only update active participants
          },
        });

        if (participant) {
          await prisma.roomParticipant.update({
            where: { id: participant.id },
            data: {
              audioOn: audioState !== undefined ? audioState : participant.audioOn,
              videoOn: videoState !== undefined ? videoState : participant.videoOn,
            },
          });
        }
      } catch (dbError) {
        logger.warn(`Error updating participant media state for ${socket.user.username}:`, dbError.message);
        // Continue with broadcast even if DB update fails
      }

      // Broadcast to room
      socket.to(roomId).emit(SocketEvents.MEDIA_STATE_CHANGED, {
        userId: socket.userId,
        username: socket.user.username,
        audioOn: audioState,
        videoOn: videoState,
        roomId,
      });

      logger.debug(`Media state changed for ${socket.user.username} in room ${roomId}: audio=${audioState}, video=${videoState}`);
    } catch (error) {
      logger.error(`Error handling media toggle for ${socket.user?.username}:`, {
        error: error.message,
        stack: error.stack,
        roomId: data?.roomId,
      });
      socket.emit(SocketEvents.SIGNALING_ERROR, {
        message: 'Failed to update media state',
        error: error.message || 'Unknown error occurred',
        roomId: data?.roomId,
      });
    }
  });
  /**
   * Handle screen share start
   */
  socket.on(SocketEvents.SCREEN_SHARE_START, async (data) => {
    try {
      const { roomId } = data;

      if (!roomId) {
        return socket.emit(SocketEvents.ERROR, {
          message: 'Room ID is required',
        });
      }

      // Notify all users in the room that screen sharing started
      socket.to(roomId).emit(SocketEvents.SCREEN_SHARE_STARTED, {
        userId: socket.userId,
        username: socket.user.username,
        user: {
          id: socket.userId,
          username: socket.user.username,
          avatarUrl: socket.user.avatarUrl,
        },
        roomId,
      });

      logger.debug(`Screen share started by ${socket.user.username} in room ${roomId}`);
    } catch (error) {
      logger.error('Error handling screen share start:', error);
      socket.emit(SocketEvents.ERROR, {
        message: 'Failed to start screen share',
        error: error.message,
      });
    }
  });

  /**
   * Handle screen share stop
   */
  socket.on(SocketEvents.SCREEN_SHARE_STOP, async (data) => {
    try {
      const { roomId } = data;

      if (!roomId) {
        return socket.emit(SocketEvents.ERROR, {
          message: 'Room ID is required',
        });
      }

      // Notify all users in the room that screen sharing stopped
      socket.to(roomId).emit(SocketEvents.SCREEN_SHARE_STOPPED, {
        userId: socket.userId,
        username: socket.user.username,
        roomId,
      });

      logger.debug(`Screen share stopped by ${socket.user.username} in room ${roomId}`);
    } catch (error) {
      logger.error('Error handling screen share stop:', error);
      socket.emit(SocketEvents.ERROR, {
        message: 'Failed to stop screen share',
        error: error.message,
      });
    }
  });
};

export default {
  setupSignalingHandlers,
};

