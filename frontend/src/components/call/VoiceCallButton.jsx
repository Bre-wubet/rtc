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

const VoiceCallButton = ({ targetUserId, roomId, onStartCall, size = 'sm' }) => {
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
        
        // Verify room was created correctly with HOST role
        console.log('[VoiceCallButton] Room created:', {
          roomId: room?.id,
          participants: room?.participants?.map(p => ({
            userId: p.userId || p.user?.id,
            username: p.user?.username || p.username,
            role: p.role,
          })),
          hostParticipant: room?.participants?.find(p => p.role === 'HOST'),
        });
        
        if (!room?.participants?.some(p => p.role === 'HOST')) {
          console.error('[VoiceCallButton] WARNING: Room created without HOST!', room);
        }
        
        activeRoomId = room?.id;
      }

      // Set call type FIRST before navigation
      // This ensures we're starting fresh with the correct call type
      startCall(CALL_TYPE.VOICE); // Set VOICE call type in peer store
      
      // Also set in call store for consistency
      setCurrentCall({
        callType: 'VOICE',
        roomId: activeRoomId,
        receiverId: targetUserId,
        startTime: new Date(),
      });
      
      console.log('[VoiceCallButton] Starting VOICE call to room:', activeRoomId, 'callType: VOICE');

      // Navigate to voice call page
      if (activeRoomId) {
        navigate(`/call/voice/${activeRoomId}`);
        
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
      size={size}
      onClick={handleClick}
      disabled={isCalling}
      isLoading={isCalling}
      className="whitespace-nowrap"
    >
      <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
        <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
      </svg>
      Voice Call
    </Button>
  );
};

export default VoiceCallButton;

