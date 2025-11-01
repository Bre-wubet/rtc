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

      // Validate required fields
      if (!callType || typeof callType !== 'string') {
        logger.warn(`Invalid call type provided by ${socket.user?.username}: ${callType}`);
        return socket.emit(SocketEvents.CALL_ERROR, {
          message: 'Call type is required and must be a string (VIDEO or VOICE)',
          callType: callType || null,
        });
      }

      if (!roomId || typeof roomId !== 'string' || roomId.trim() === '') {
        logger.warn(`Invalid room ID provided by ${socket.user?.username}: ${roomId}`);
        return socket.emit(SocketEvents.CALL_ERROR, {
          message: 'Room ID is required and must be a valid string',
          roomId: roomId || null,
        });
      }

      // Validate call type
      const validCallTypes = ['VIDEO', 'VOICE'];
      if (!validCallTypes.includes(callType.toUpperCase())) {
        logger.warn(`Invalid call type: ${callType}`);
        return socket.emit(SocketEvents.CALL_ERROR, {
          message: `Call type must be one of: ${validCallTypes.join(', ')}`,
          callType,
        });
      }

      // Normalize call type
      const normalizedCallType = callType.toUpperCase();

      // Create call record
      let call;
      try {
        call = await callService.startCall({
          callType: normalizedCallType,
          roomId,
          initiatorId: socket.userId,
          receiverId,
        });

        if (!call || !call.id) {
          throw new Error('Call service returned invalid call object');
        }
      } catch (callError) {
        logger.error(`Error creating call record for ${socket.user.username}:`, callError);
        return socket.emit(SocketEvents.CALL_ERROR, {
          message: 'Failed to create call record',
          error: callError.message || 'Unknown error',
          roomId,
        });
      }

      // Notify receiver if specified
      if (receiverId) {
        // Validate receiver ID
        if (typeof receiverId !== 'string' || receiverId.trim() === '') {
          logger.warn(`Invalid receiver ID: ${receiverId}`);
        } else {
          // Emit to specific user's personal room (user joins this on connect)
          const userRoom = `user:${receiverId}`;
          io.to(userRoom).emit(SocketEvents.INCOMING_CALL, {
            call: {
              id: call.id,
              callType: call.callType,
              roomId: call.roomId,
              initiatorId: call.initiatorId,
              receiverId: call.receiverId,
              status: call.status,
              createdAt: call.createdAt,
            },
            from: {
              id: socket.user.id,
              username: socket.user.username,
              avatarUrl: socket.user.avatarUrl,
            },
          });

          try {
            await notifyIncomingCall(receiverId, {
              callId: call.id,
              callerName: socket.user.username,
              callType: normalizedCallType,
            });
          } catch (notifError) {
            logger.warn(`Error sending call notification to ${receiverId}:`, notifError.message);
            // Don't fail the call if notification fails
          }
        }
      } else {
        // Broadcast to room (exclude caller)
        socket.to(roomId).emit(SocketEvents.INCOMING_CALL, {
          call: {
            id: call.id,
            callType: call.callType,
            roomId: call.roomId,
            initiatorId: call.initiatorId,
            status: call.status,
            createdAt: call.createdAt,
          },
          from: {
            id: socket.user.id,
            username: socket.user.username,
            avatarUrl: socket.user.avatarUrl,
          },
        });
      }

      logger.info(`Call started: ${call.id} (${normalizedCallType}) by ${socket.user.username} in room ${roomId}`);

      // Start recording if enabled (non-blocking)
      try {
        const recording = await startRecording(call.id, {
          callType: normalizedCallType,
          roomId,
        });
        logger.debug(`Recording started for call ${call.id}: ${recording.recordingId}`);
      } catch (recordingError) {
        logger.warn(`Recording could not be started for call ${call.id}:`, recordingError.message);
        // Don't fail the call if recording fails
      }

      // Confirm call started to caller
      socket.emit(SocketEvents.CALL_STARTED, { 
        call: {
          id: call.id,
          callType: call.callType,
          roomId: call.roomId,
          initiatorId: call.initiatorId,
          receiverId: call.receiverId,
          status: call.status,
          createdAt: call.createdAt,
        },
      });
    } catch (error) {
      logger.error(`Error starting call for user ${socket.user?.username}:`, {
        error: error.message,
        stack: error.stack,
        data,
      });
      socket.emit(SocketEvents.CALL_ERROR, {
        message: 'Failed to start call',
        error: error.message || 'Unknown error occurred',
        roomId: data?.roomId,
        callType: data?.callType,
      });
    }
  });

  /**
   * End a call
   */
  socket.on(SocketEvents.END_CALL, async (data) => {
    try {
      const { callId, status } = data;

      // Validate call ID
      if (!callId || typeof callId !== 'string' || callId.trim() === '') {
        logger.warn(`Invalid call ID provided by ${socket.user?.username}: ${callId}`);
        return socket.emit(SocketEvents.CALL_ERROR, {
          message: 'Call ID is required and must be a valid string',
          callId: callId || null,
        });
      }

      // Validate status
      const validStatuses = ['COMPLETED', 'CANCELLED', 'MISSED', 'REJECTED'];
      const callStatus = (status && validStatuses.includes(status.toUpperCase())) 
        ? status.toUpperCase() 
        : 'COMPLETED';

      // End call
      let call;
      try {
        call = await callService.endCall(callId, callStatus);
        
        if (!call || !call.id) {
          throw new Error('Call service returned invalid call object');
        }
      } catch (callError) {
        logger.error(`Error ending call ${callId} for ${socket.user.username}:`, callError);
        return socket.emit(SocketEvents.CALL_ERROR, {
          message: 'Failed to end call',
          error: callError.message || 'Call not found or already ended',
          callId,
        });
      }

      // Verify user has permission to end this call
      if (call.initiatorId !== socket.userId && call.receiverId !== socket.userId) {
        logger.warn(`User ${socket.user.username} attempted to end call ${callId} without permission`);
        return socket.emit(SocketEvents.CALL_ERROR, {
          message: 'You do not have permission to end this call',
          callId,
        });
      }

      // Stop recording if started (non-blocking)
      try {
        await stopRecording(callId);
        logger.debug(`Recording stopped for call ${callId}`);
      } catch (recordingError) {
        logger.warn(`Recording could not be stopped for call ${callId}:`, recordingError.message);
        // Don't fail the call ending if recording stop fails
      }

      // Notify participants in room
      if (call.roomId) {
        socket.to(call.roomId).emit(SocketEvents.CALL_ENDED, {
          call: {
            id: call.id,
            callType: call.callType,
            roomId: call.roomId,
            status: call.status,
            endedAt: call.endedAt,
          },
          endedBy: {
            id: socket.user.id,
            username: socket.user.username,
          },
        });
      }

      // Notify the other party directly if it's a 1:1 call
      const otherPartyId = call.initiatorId === socket.userId ? call.receiverId : call.initiatorId;
      if (otherPartyId) {
        const otherPartyRoom = `user:${otherPartyId}`;
        io.to(otherPartyRoom).emit(SocketEvents.CALL_ENDED, {
          call: {
            id: call.id,
            callType: call.callType,
            roomId: call.roomId,
            status: call.status,
            endedAt: call.endedAt,
          },
          endedBy: {
            id: socket.user.id,
            username: socket.user.username,
            avatarUrl: socket.user.avatarUrl,
          },
        });
      }

      // Confirm to caller
      socket.emit(SocketEvents.CALL_ENDED, {
        call: {
          id: call.id,
          callType: call.callType,
          roomId: call.roomId,
          status: call.status,
          endedAt: call.endedAt,
        },
      });

      logger.info(`Call ended: ${callId} (${call.callType}, status: ${callStatus}) by ${socket.user.username} in room ${call.roomId}`);
    } catch (error) {
      logger.error(`Error ending call for user ${socket.user?.username}:`, {
        error: error.message,
        stack: error.stack,
        callId: data?.callId,
      });
      socket.emit(SocketEvents.CALL_ERROR, {
        message: 'Failed to end call',
        error: error.message || 'Unknown error occurred',
        callId: data?.callId,
      });
    }
  });

  /**
   * Handle call rejection
   */
  socket.on(SocketEvents.REJECT_CALL, async (data) => {
    try {
      const { callId } = data;

      // Validate call ID
      if (!callId || typeof callId !== 'string' || callId.trim() === '') {
        logger.warn(`Invalid call ID provided by ${socket.user?.username}: ${callId}`);
        return socket.emit(SocketEvents.CALL_ERROR, {
          message: 'Call ID is required and must be a valid string',
          callId: callId || null,
        });
      }

      // Update call status
      let call;
      try {
        call = await callService.updateCallStatus(callId, 'CANCELLED');
        
        if (!call || !call.id) {
          throw new Error('Call service returned invalid call object');
        }
      } catch (callError) {
        logger.error(`Error updating call status for ${socket.user.username}:`, callError);
        return socket.emit(SocketEvents.CALL_ERROR, {
          message: 'Failed to reject call',
          error: callError.message || 'Call not found or already ended',
          callId,
        });
      }

      // Verify user has permission to reject this call
      if (call.receiverId && call.receiverId !== socket.userId && call.initiatorId !== socket.userId) {
        logger.warn(`User ${socket.user.username} attempted to reject call ${callId} without permission`);
        return socket.emit(SocketEvents.CALL_ERROR, {
          message: 'You do not have permission to reject this call',
          callId,
        });
      }

      // Notify caller
      if (call.initiatorId && call.initiatorId !== socket.userId) {
        const callerRoom = `user:${call.initiatorId}`;
        io.to(callerRoom).emit(SocketEvents.CALL_REJECTED, {
          call: {
            id: call.id,
            callType: call.callType,
            roomId: call.roomId,
            status: call.status,
          },
          rejectedBy: {
            id: socket.user.id,
            username: socket.user.username,
            avatarUrl: socket.user.avatarUrl,
          },
        });
      }

      // Notify participants in room
      if (call.roomId) {
        socket.to(call.roomId).emit(SocketEvents.CALL_REJECTED, {
          call: {
            id: call.id,
            callType: call.callType,
            roomId: call.roomId,
            status: call.status,
          },
          rejectedBy: {
            id: socket.user.id,
            username: socket.user.username,
          },
        });
      }

      // Confirm to rejecter
      socket.emit(SocketEvents.CALL_REJECTED, {
        call: {
          id: call.id,
          callType: call.callType,
          roomId: call.roomId,
          status: call.status,
        },
      });

      logger.info(`Call rejected: ${callId} (${call.callType}) by ${socket.user.username}`);
    } catch (error) {
      logger.error(`Error rejecting call for user ${socket.user?.username}:`, {
        error: error.message,
        stack: error.stack,
        callId: data?.callId,
      });
      socket.emit(SocketEvents.CALL_ERROR, {
        message: 'Failed to reject call',
        error: error.message || 'Unknown error occurred',
        callId: data?.callId,
      });
    }
  });

  /**
   * Handle call acceptance
   */
  socket.on(SocketEvents.ACCEPT_CALL, async (data) => {
    try {
      const { callId } = data;

      // Validate call ID
      if (!callId || typeof callId !== 'string' || callId.trim() === '') {
        logger.warn(`Invalid call ID provided by ${socket.user?.username}: ${callId}`);
        return socket.emit(SocketEvents.CALL_ERROR, {
          message: 'Call ID is required and must be a valid string',
          callId: callId || null,
        });
      }

      // Update call status
      let call;
      try {
        call = await callService.updateCallStatus(callId, 'ONGOING');
        
        if (!call || !call.id) {
          throw new Error('Call service returned invalid call object');
        }
      } catch (callError) {
        logger.error(`Error updating call status for ${socket.user.username}:`, callError);
        return socket.emit(SocketEvents.CALL_ERROR, {
          message: 'Failed to update call status',
          error: callError.message || 'Call not found or already ended',
          callId,
        });
      }

      // Verify user has permission to accept this call
      if (call.receiverId && call.receiverId !== socket.userId && call.initiatorId !== socket.userId) {
        logger.warn(`User ${socket.user.username} attempted to accept call ${callId} without permission`);
        return socket.emit(SocketEvents.CALL_ERROR, {
          message: 'You do not have permission to accept this call',
          callId,
        });
      }

      // Notify participants in room
      if (call.roomId) {
        socket.to(call.roomId).emit(SocketEvents.CALL_ACCEPTED, {
          call: {
            id: call.id,
            callType: call.callType,
            roomId: call.roomId,
            initiatorId: call.initiatorId,
            receiverId: call.receiverId,
            status: call.status,
          },
          acceptedBy: {
            id: socket.user.id,
            username: socket.user.username,
          },
        });
      }

      // Notify the initiator directly
      if (call.initiatorId && call.initiatorId !== socket.userId) {
        const initiatorRoom = `user:${call.initiatorId}`;
        io.to(initiatorRoom).emit(SocketEvents.CALL_ACCEPTED, {
          call: {
            id: call.id,
            callType: call.callType,
            roomId: call.roomId,
            initiatorId: call.initiatorId,
            receiverId: call.receiverId,
            status: call.status,
          },
          acceptedBy: {
            id: socket.user.id,
            username: socket.user.username,
            avatarUrl: socket.user.avatarUrl,
          },
        });
      }

      // Confirm to accepter
      socket.emit(SocketEvents.CALL_ACCEPTED, {
        call: {
          id: call.id,
          callType: call.callType,
          roomId: call.roomId,
          initiatorId: call.initiatorId,
          receiverId: call.receiverId,
          status: call.status,
        },
      });

      logger.info(`Call accepted: ${callId} (${call.callType}) by ${socket.user.username} in room ${call.roomId}`);
    } catch (error) {
      logger.error(`Error accepting call for user ${socket.user?.username}:`, {
        error: error.message,
        stack: error.stack,
        callId: data?.callId,
      });
      socket.emit(SocketEvents.CALL_ERROR, {
        message: 'Failed to accept call',
        error: error.message || 'Unknown error occurred',
        callId: data?.callId,
      });
    }
  });
};

export default {
  setupCallHandlers,
};

