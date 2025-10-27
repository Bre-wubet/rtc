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
  socket.on(SocketEvents.OFFER, (data) => {
    try {
      const { roomId, offer, targetUserId } = data;

      if (!roomId || !offer) {
        return socket.emit(SocketEvents.SIGNALING_ERROR, {
          message: 'Room ID and offer are required',
        });
      }

      // If target is specified, send to specific user
      if (targetUserId) {
        socket.to(targetUserId).emit(SocketEvents.OFFER, {
          from: socket.userId,
          username: socket.user.username,
          offer,
          roomId,
        });
      } else {
        // Broadcast to all in room except sender
        socket.to(roomId).emit(SocketEvents.OFFER, {
          from: socket.userId,
          username: socket.user.username,
          offer,
          roomId,
        });
      }

      logger.debug(`Offer sent from ${socket.user.username} to room ${roomId}`);
    } catch (error) {
      logger.error('Error handling offer:', error);
      socket.emit(SocketEvents.SIGNALING_ERROR, {
        message: 'Failed to send offer',
        error: error.message,
      });
    }
  });

  /**
   * Handle WebRTC answer
   */
  socket.on(SocketEvents.ANSWER, (data) => {
    try {
      const { roomId, answer, targetUserId } = data;

      if (!roomId || !answer) {
        return socket.emit(SocketEvents.SIGNALING_ERROR, {
          message: 'Room ID and answer are required',
        });
      }

      // If target is specified, send to specific user
      if (targetUserId) {
        socket.to(targetUserId).emit(SocketEvents.ANSWER, {
          from: socket.userId,
          username: socket.user.username,
          answer,
          roomId,
        });
      } else {
        // Broadcast to all in room except sender
        socket.to(roomId).emit(SocketEvents.ANSWER, {
          from: socket.userId,
          username: socket.user.username,
          answer,
          roomId,
        });
      }

      logger.debug(`Answer sent from ${socket.user.username} to room ${roomId}`);
    } catch (error) {
      logger.error('Error handling answer:', error);
      socket.emit(SocketEvents.SIGNALING_ERROR, {
        message: 'Failed to send answer',
        error: error.message,
      });
    }
  });

  /**
   * Handle ICE candidate
   */
  socket.on(SocketEvents.ICE_CANDIDATE, (data) => {
    try {
      const { roomId, candidate, targetUserId } = data;

      if (!roomId || !candidate) {
        return socket.emit(SocketEvents.SIGNALING_ERROR, {
          message: 'Room ID and candidate are required',
        });
      }

      // If target is specified, send to specific user
      if (targetUserId) {
        socket.to(targetUserId).emit(SocketEvents.ICE_CANDIDATE, {
          from: socket.userId,
          username: socket.user.username,
          candidate,
          roomId,
        });
      } else {
        // Broadcast to all in room except sender
        socket.to(roomId).emit(SocketEvents.ICE_CANDIDATE, {
          from: socket.userId,
          username: socket.user.username,
          candidate,
          roomId,
        });
      }

      logger.debug(`ICE candidate sent from ${socket.user.username}`);
    } catch (error) {
      logger.error('Error handling ICE candidate:', error);
      socket.emit(SocketEvents.SIGNALING_ERROR, {
        message: 'Failed to send ICE candidate',
        error: error.message,
      });
    }
  });

  /**
   * Handle media state changes (mute/unmute)
   */
  socket.on(SocketEvents.MEDIA_TOGGLE, async (data) => {
    try {
      const { roomId, audioOn, videoOn } = data;

      // Update participant state in database
      const participant = await prisma.roomParticipant.findFirst({
        where: {
          roomId,
          userId: socket.userId,
        },
      });

      if (participant) {
        await prisma.roomParticipant.update({
          where: { id: participant.id },
          data: {
            audioOn: audioOn !== undefined ? audioOn : participant.audioOn,
            videoOn: videoOn !== undefined ? videoOn : participant.videoOn,
          },
        });
      }

      // Broadcast to room
      socket.to(roomId).emit(SocketEvents.MEDIA_STATE_CHANGED, {
        userId: socket.userId,
        username: socket.user.username,
        audioOn,
        videoOn,
        roomId,
      });

      logger.debug(`Media state changed for ${socket.user.username}`);
    } catch (error) {
      logger.error('Error handling media toggle:', error);
      socket.emit(SocketEvents.ERROR, {
        message: 'Failed to update media state',
        error: error.message,
      });
    }
  });
};

export default {
  setupSignalingHandlers,
};

