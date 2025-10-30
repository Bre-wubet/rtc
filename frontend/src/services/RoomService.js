/**
 * Room Service
 * Handles different room types and configurations for WebRTC calls
 */
import { ROOM_TYPE } from '../utils/constants.js';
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
      // Join room via API
      const room = await roomApi.joinRoom(roomId);
      
      // Setup socket connection
      const { emit } = useSocketStore.getState();
      emit('join_room', { roomId });
      
      // Set current room in peer store
      const { setCurrentRoom } = usePeerStore.getState();
      setCurrentRoom(roomId);
      
      return room;
    } catch (error) {
      console.error('Error joining room:', error);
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
      // Leave room via API
      await roomApi.leaveRoom(roomId);
      
      // Notify via socket
      const { emit } = useSocketStore.getState();
      emit('leave_room', { roomId });
      
      // Cleanup peer connections
      const { cleanup, setCurrentRoom } = usePeerStore.getState();
      cleanup();
      setCurrentRoom(null);
    } catch (error) {
      console.error('Error leaving room:', error);
      throw error;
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
   * @returns {Promise<void>}
   */
  async setupConnectionsByRoomType(room, userId, sendOffer) {
    const { type } = room;
    const getPid = (p) => p?.userId ?? p?.user?.id ?? p?.id;
    
    switch (type) {
      case ROOM_TYPE.ONE_TO_ONE:
        // Find the other participant
        const otherParticipant = (room.participants || []).find(p => getPid(p) && getPid(p) !== userId);
        if (otherParticipant) {
          await sendOffer(getPid(otherParticipant));
        }
        break;
        
      case ROOM_TYPE.MANY_TO_MANY:
        // Connect to all participants
        for (const participant of (room.participants || [])) {
          const pid = getPid(participant);
          if (pid && pid !== userId) {
            await sendOffer(pid);
          }
        }
        break;
        
      case ROOM_TYPE.ONE_TO_MANY:
        // If user is host, send offers to all participants
        // If user is participant, wait for offer from host
        const isHost = (room.participants || []).find(p => getPid(p) === userId)?.role === 'HOST';
        if (isHost) {
          for (const participant of (room.participants || [])) {
            const pid = getPid(participant);
            if (pid && pid !== userId) {
              await sendOffer(pid);
            }
          }
        }
        break;
        
      case ROOM_TYPE.MANY_TO_ONE:
        // If user is the target, wait for offers
        // If user is participant, send offer to target
        const isTarget = (room.participants || []).find(p => getPid(p) === userId)?.role === 'TARGET';
        if (!isTarget) {
          const target = (room.participants || []).find(p => p.role === 'TARGET');
          const targetId = target && getPid(target);
          if (targetId) {
            await sendOffer(targetId);
          }
        }
        break;
        
      default:
        console.warn('Unknown room type:', type);
    }
  }
}

export default new RoomService();