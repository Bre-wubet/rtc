/**
 * VoiceCallButton Component
 * Initiates a voice call
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../shared/Button.jsx';
import usePeerStore from '../../store/usePeerStore.js';
import useCallStore from '../../store/useCallStore.js';
import roomApi from '../../api/roomApi.js';
import { CALL_TYPE } from '../../utils/constants.js';

const VoiceCallButton = ({ targetUserId, roomId, onStartCall }) => {
  const [isCalling, setIsCalling] = useState(false);
  const navigate = useNavigate();
  const { startCall } = usePeerStore();
  const { startCall: startCallSignal } = useCallStore();

  const handleClick = async () => {
    setIsCalling(true);
    try {
      // Set call type FIRST before navigation
      startCall(CALL_TYPE.VOICE); // Set VOICE call type in peer store
      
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

      // Navigate to room FIRST
      if (activeRoomId) {
        navigate(`/room/${activeRoomId}`);
        
        // Wait a moment for navigation to complete and room to initialize
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Start call signaling AFTER navigation
        // This ensures the room is ready when the receiver accepts
        startCallSignal({ callType: 'VOICE', roomId: activeRoomId, receiverId: targetUserId });
      }

      await onStartCall?.(targetUserId, 'VOICE');
    } catch (error) {
      console.error('Voice call error:', error);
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
      <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
        <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
      </svg>
      Voice Call
    </Button>
  );
};

export default VoiceCallButton;

