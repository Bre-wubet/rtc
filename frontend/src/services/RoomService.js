/**
 * Room Service
 * Handles different room types and configurations for WebRTC calls
 */
import { ROOM_TYPE, SOCKET_EVENTS } from '../utils/constants.js';
import roomApi from '../api/roomApi.js';
import usePeerStore from '../store/usePeerStore.js';
import useSocketStore from '../store/useSocketStore.js';

class RoomService {
  /**
   * Create a new room with specified type
   * @param {Object} options - Room creation options
   * @param {string} options.name - Room name
   * @param {string} options.type - Room type (ONE_TO_ONE, MANY_TO_MANY, ONE_TO_MANY, MANY_TO_ONE)
   * @param {boolean} options.isPrivate - Whether the room is private
   * @param {Array<string>} options.participantIds - Initial participant IDs
   * @returns {Promise<Object>} Created room
   */
  async createRoom(options) {
    try {
      const room = await roomApi.createRoom(options);
      return room;
    } catch (error) {
      console.error('Error creating room:', error);
      throw error;
    }
  }

  /**
   * Join a room and setup appropriate connection type
   * @param {string} roomId - Room ID
   * @returns {Promise<Object>} Room details
   */
  async joinRoom(roomId) {
    try {
      if (!roomId) {
        throw new Error('Room ID is required');
      }

      // Join room via API first
      const room = await roomApi.joinRoom(roomId);
      
      if (!room) {
        throw new Error('Failed to join room: No room data returned');
      }
      
      // Setup socket connection - use correct event name
      const { emit, isConnected } = useSocketStore.getState();
      
      if (!isConnected) {
        console.warn('[RoomService] Socket not connected, attempting to join socket room anyway');
      }
      
      emit(SOCKET_EVENTS.JOIN_ROOM, { roomId });
      
      // Set current room in peer store
      const { setCurrentRoom } = usePeerStore.getState();
      setCurrentRoom(room.id || roomId);
      
      return room;
    } catch (error) {
      console.error('[RoomService] Error joining room:', error);
      
      // If API join failed, still try socket join for resilience
      try {
        const { emit } = useSocketStore.getState();
        emit(SOCKET_EVENTS.JOIN_ROOM, { roomId });
      } catch (socketErr) {
        console.error('[RoomService] Failed to emit socket join:', socketErr);
      }
      
      throw error;
    }
  }

  /**
   * Leave a room and cleanup connections
   * @param {string} roomId - Room ID
   * @returns {Promise<void>}
   */
  async leaveRoom(roomId) {
    try {
      if (!roomId) {
        console.warn('[RoomService] No roomId provided for leaveRoom');
        return;
      }

      // Notify via socket first (so other participants know immediately)
      try {
        const { emit } = useSocketStore.getState();
        emit(SOCKET_EVENTS.LEAVE_ROOM, { roomId });
      } catch (socketErr) {
        console.warn('[RoomService] Failed to emit socket leave:', socketErr);
      }
      
      // Leave room via API
      try {
        await roomApi.leaveRoom(roomId);
      } catch (apiErr) {
        // If API fails, log but don't throw - socket leave is more important
        console.warn('[RoomService] API leave failed:', apiErr);
      }
      
      // Cleanup peer connections
      const { cleanup, setCurrentRoom } = usePeerStore.getState();
      cleanup();
      setCurrentRoom(null);
    } catch (error) {
      console.error('[RoomService] Error leaving room:', error);
      // Don't throw - cleanup should always happen
    }
  }

  /**
   * End call for all participants (host only)
   * @param {string} roomId - Room ID
   * @returns {Promise<void>}
   */
  async endCallForAll(roomId) {
    try {
      const { emit } = useSocketStore.getState();
      emit('end_call_for_all', { roomId });
      
      // Cleanup peer connections
      const { cleanup } = usePeerStore.getState();
      cleanup();
    } catch (error) {
      console.error('Error ending call for all:', error);
      throw error;
    }
  }

  /**
   * Setup appropriate connection based on room type
   * @param {Object} room - Room object
   * @param {string} userId - Current user ID
   * @param {Function} sendOffer - Function to send WebRTC offer
   * @returns {Promise<void>}
   */
  async setupConnectionsByRoomType(room, userId, sendOffer) {
    const { type } = room;
    const getPid = (p) => {
      // Try multiple possible property paths
      return p?.userId || p?.user?.id || p?.user?.userId || p?.id || null;
    };
    
    // Get all participants, excluding current user
    const otherParticipants = (room.participants || [])
      .map(p => ({
        participant: p,
        userId: getPid(p)
      }))
      .filter(({ userId: pid }) => pid && pid !== userId);
    
    console.log('[RoomService] Setting up connections:', {
      roomType: type,
      currentUserId: userId,
      otherParticipants: otherParticipants.map(p => p.userId),
      totalParticipants: room.participants?.length || 0
    });
    
    switch (type) {
      case ROOM_TYPE.ONE_TO_ONE:
        // Find the other participant
        if (otherParticipants.length > 0) {
          const otherUserId = otherParticipants[0].userId;
          console.log('[RoomService] Sending offer to other participant:', otherUserId);
          try {
            // Check if connection already exists
            const { peers } = usePeerStore.getState();
            if (!peers[otherUserId]) {
              await sendOffer(otherUserId);
            } else {
              console.log(`[RoomService] Peer connection already exists for ${otherUserId}, skipping offer`);
            }
          } catch (err) {
            console.error('[RoomService] Failed to send offer:', err);
            // Don't throw - connection might already exist
          }
        } else {
          console.warn('[RoomService] ONE_TO_ONE room: Other participant not found. Participants:', room.participants);
          // If no other participant found, check if room just needs time for them to join
          // This is handled by VideoCallRoom waiting logic
        }
        break;
        
      case ROOM_TYPE.MANY_TO_MANY:
        // Connect to all participants
        const { peers } = usePeerStore.getState();
        for (const { userId: pid } of otherParticipants) {
          if (pid) {
            try {
              // Check if connection already exists
              if (!peers[pid]) {
                console.log('[RoomService] Sending offer to participant:', pid);
                await sendOffer(pid);
                // Small delay between offers to avoid overwhelming
                await new Promise(resolve => setTimeout(resolve, 100));
              } else {
                console.log(`[RoomService] Peer connection already exists for ${pid}, skipping offer`);
              }
            } catch (err) {
              console.error(`[RoomService] Failed to send offer to ${pid}:`, err);
              // Continue with other participants
            }
          }
        }
        break;
        
      case ROOM_TYPE.ONE_TO_MANY:
        // If user is host, send offers to all participants
        // If user is participant, wait for offer from host
        const currentParticipant = (room.participants || []).find(p => getPid(p) === userId);
        const isHost = currentParticipant?.role === 'HOST';
        
        if (isHost) {
          console.log('[RoomService] User is host, sending offers to participants');
          for (const { userId: pid } of otherParticipants) {
            if (pid) {
              try {
                console.log('[RoomService] Sending offer to participant:', pid);
                await sendOffer(pid);
                await new Promise(resolve => setTimeout(resolve, 100));
              } catch (err) {
                console.error(`[RoomService] Failed to send offer to ${pid}:`, err);
              }
            }
          }
        } else {
          console.log('[RoomService] User is participant, waiting for offer from host');
        }
        break;
        
      case ROOM_TYPE.MANY_TO_ONE:
        // If user is the target, wait for offers
        // If user is participant, send offer to target
        const currentP = (room.participants || []).find(p => getPid(p) === userId);
        const isTarget = currentP?.role === 'TARGET';
        
        if (!isTarget) {
          const target = (room.participants || []).find(p => p.role === 'TARGET');
          const targetId = target && getPid(target);
          if (targetId) {
            console.log('[RoomService] Sending offer to target:', targetId);
            try {
              await sendOffer(targetId);
            } catch (err) {
              console.error('[RoomService] Failed to send offer to target:', err);
              throw err;
            }
          } else {
            console.warn('[RoomService] Target participant not found');
          }
        } else {
          console.log('[RoomService] User is target, waiting for offers');
        }
        break;
        
      default:
        console.warn('Unknown room type:', type);
    }
  }
}

export default new RoomService();