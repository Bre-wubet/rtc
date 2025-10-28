/**
 * VoiceCallButton Component
 * Initiates a voice call
 */
import { useState } from 'react';
import Button from '../shared/Button.jsx';
import { usePeerStore } from '../../store/usePeerStore.js';

const VoiceCallButton = ({ targetUserId, onStartCall }) => {
  const [isCalling, setIsCalling] = useState(false);
  const { startCall } = usePeerStore();

  const handleClick = async () => {
    setIsCalling(true);
    startCall('VOICE');
    await onStartCall?.(targetUserId, 'VOICE');
    setIsCalling(false);
  };

  return (
    <Button
      variant="primary"
      onClick={handleClick}
      disabled={isCalling}
      isLoading={isCalling}
    >
      <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
        <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
      </svg>
      Voice Call
    </Button>
  );
};

export default VoiceCallButton;

