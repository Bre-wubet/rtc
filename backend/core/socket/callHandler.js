/**
 * Call Management Handlers
 * Handles call start, end, and tracking
 */
import callService from '../../services/callService.js';
import { notifyIncomingCall } from '../../services/notificationService.js';
import { startRecording, stopRecording } from '../../services/recordingService.js';
import logger from '../../utils/logger.js';
import SocketEvents from './events.js';

/**
 * Setup call management handlers
 */
export const setupCallHandlers = (io, socket) => {
  /**
   * Start a call
   */
  socket.on(SocketEvents.START_CALL, async (data) => {
    try {
      const { callType, roomId, receiverId } = data;

      if (!callType || !roomId) {
        return socket.emit(SocketEvents.CALL_ERROR, {
          message: 'Call type and room ID are required',
        });
      }

      // Create call record
      const call = await callService.startCall({
        callType,
        roomId,
        initiatorId: socket.userId,
        receiverId,
      });

      // Notify receiver if specified
      if (receiverId) {
        // Emit to specific user's personal room (user joins this on connect)
        const userRoom = `user:${receiverId}`;
        io.to(userRoom).emit(SocketEvents.INCOMING_CALL, {
          call,
          from: socket.user,
        });

        try {
          await notifyIncomingCall(receiverId, {
            callId: call.id,
            callerName: socket.user.username,
            callType,
          });
        } catch (error) {
          logger.error('Error sending call notification:', error);
        }
      } else {
        // Broadcast to room (exclude caller)
        io.to(roomId).emit(SocketEvents.INCOMING_CALL, {
          call,
          from: socket.user,
        });
      }

      logger.info(`Call started: ${call.id} by ${socket.user.username}`);

      // Start recording if enabled
      try {
        const recording = await startRecording(call.id, {
          callType,
          roomId,
        });
        logger.debug(`Recording started for call ${call.id}: ${recording.recordingId}`);
      } catch (error) {
        logger.warn('Recording could not be started:', error.message);
        // Don't fail the call if recording fails
      }

      socket.emit(SocketEvents.CALL_STARTED, { call });
    } catch (error) {
      logger.error('Error starting call:', error);
      socket.emit(SocketEvents.CALL_ERROR, {
        message: 'Failed to start call',
        error: error.message,
      });
    }
  });

  /**
   * End a call
   */
  socket.on(SocketEvents.END_CALL, async (data) => {
    try {
      const { callId, status } = data;

      if (!callId) {
        return socket.emit(SocketEvents.CALL_ERROR, {
          message: 'Call ID is required',
        });
      }

      const call = await callService.endCall(callId, status || 'COMPLETED');

      // Stop recording if started
      try {
        await stopRecording(callId);
        logger.debug(`Recording stopped for call ${callId}`);
      } catch (error) {
        logger.warn('Recording could not be stopped:', error.message);
      }

      // Notify participants
      if (call.roomId) {
        socket.to(call.roomId).emit(SocketEvents.CALL_ENDED, {
          call,
          endedBy: socket.user.username,
        });
      }

      socket.emit(SocketEvents.CALL_ENDED, { call });

      logger.info(`Call ended: ${callId} by ${socket.user.username}`);
    } catch (error) {
      logger.error('Error ending call:', error);
      socket.emit(SocketEvents.CALL_ERROR, {
        message: 'Failed to end call',
        error: error.message,
      });
    }
  });

  /**
   * Handle call rejection
   */
  socket.on(SocketEvents.REJECT_CALL, async (data) => {
    try {
      const { callId } = data;

      if (!callId) {
        return socket.emit(SocketEvents.CALL_ERROR, {
          message: 'Call ID is required',
        });
      }

      const call = await callService.updateCallStatus(callId, 'CANCELLED');

      // Notify caller
      if (call.initiatorId) {
        const callerRoom = `user:${call.initiatorId}`;
        io.to(callerRoom).emit(SocketEvents.CALL_REJECTED, {
          call,
          rejectedBy: socket.user.username,
        });
      }

      socket.emit(SocketEvents.CALL_REJECTED, { call });

      logger.info(`Call rejected: ${callId} by ${socket.user.username}`);
    } catch (error) {
      logger.error('Error rejecting call:', error);
      socket.emit(SocketEvents.CALL_ERROR, {
        message: 'Failed to reject call',
        error: error.message,
      });
    }
  });

  /**
   * Handle call acceptance
   */
  socket.on(SocketEvents.ACCEPT_CALL, async (data) => {
    try {
      const { callId } = data;

      if (!callId) {
        return socket.emit(SocketEvents.CALL_ERROR, {
          message: 'Call ID is required',
        });
      }

      const call = await callService.updateCallStatus(callId, 'ONGOING');

      // Notify participants
      if (call.roomId) {
        socket.to(call.roomId).emit(SocketEvents.CALL_ACCEPTED, {
          call,
          acceptedBy: socket.user.username,
        });
      }

      socket.emit(SocketEvents.CALL_ACCEPTED, { call });

      logger.info(`Call accepted: ${callId} by ${socket.user.username}`);
    } catch (error) {
      logger.error('Error accepting call:', error);
      socket.emit(SocketEvents.CALL_ERROR, {
        message: 'Failed to accept call',
        error: error.message,
      });
    }
  });
};

export default {
  setupCallHandlers,
};

