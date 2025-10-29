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
        const targetRoom = `user:${targetUserId}`;
        io.to(targetRoom).emit(SocketEvents.OFFER, {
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
        const targetRoom = `user:${targetUserId}`;
        io.to(targetRoom).emit(SocketEvents.ANSWER, {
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
        const targetRoom = `user:${targetUserId}`;
        io.to(targetRoom).emit(SocketEvents.ICE_CANDIDATE, {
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

