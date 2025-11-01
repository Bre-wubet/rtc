/**
 * VideoCallButton Component
 * Initiates a video call
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../shared/Button.jsx';
import usePeerStore from '../../store/usePeerStore.js';
import useCallStore from '../../store/useCallStore.js';
import roomApi from '../../api/roomApi.js';
import { CALL_TYPE } from '../../utils/constants.js';

const VideoCallButton = ({ targetUserId, roomId, onStartCall }) => {
  const [isCalling, setIsCalling] = useState(false);
  const navigate = useNavigate();
  const { startCall } = usePeerStore();
  const { startCall: startCallSignal, setCurrentCall } = useCallStore();

  const handleClick = async () => {
    setIsCalling(true);
    try {
      // IMPORTANT: Clear any previous call state first
      const { endCall: endPreviousCall } = usePeerStore.getState();
      const { setCurrentCall: clearPreviousCall } = useCallStore.getState();
      endPreviousCall();
      clearPreviousCall(null);
      
      let activeRoomId = roomId;
      
      // If not in a room, create a 1:1 private room first
      if (!activeRoomId && targetUserId) {
        const room = await roomApi.createRoom({
          name: null,
          type: 'ONE_TO_ONE',
          isPrivate: true,
          participantIds: [targetUserId],
        });
        activeRoomId = room?.id;
      }

      // Set call type FIRST before navigation
      // This ensures we're starting fresh with the correct call type
      startCall(CALL_TYPE.VIDEO); // Set VIDEO call type in peer store
      
      // Also set in call store for consistency
      setCurrentCall({
        callType: 'VIDEO',
        roomId: activeRoomId,
        receiverId: targetUserId,
        startTime: new Date(),
      });
      
      console.log('[VideoCallButton] Starting VIDEO call to room:', activeRoomId, 'callType: VIDEO');

      // Navigate to room
      if (activeRoomId) {
        navigate(`/room/${activeRoomId}`);
        
        // Wait a moment for navigation to complete and room to initialize
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Start call signaling AFTER navigation
        // This ensures the room is ready when the receiver accepts
        startCallSignal({ callType: 'VIDEO', roomId: activeRoomId, receiverId: targetUserId });
      }

      await onStartCall?.(targetUserId, 'VIDEO');
    } catch (error) {
      console.error('Video call error:', error);
    } finally {
      setIsCalling(false);
    }
  };

  return (
    <Button
      variant="primary"
      onClick={handleClick}
      disabled={isCalling}
      isLoading={isCalling}
    >
      <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
        <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
      </svg>
      Video Call
    </Button>
  );
};

export default VideoCallButton;

