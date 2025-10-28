/**
 * VideoCallButton Component
 * Initiates a video call
 */
import { useState } from 'react';
import Button from '../shared/Button.jsx';
import { usePeerStore } from '../../store/usePeerStore.js';

const VideoCallButton = ({ targetUserId, onStartCall }) => {
  const [isCalling, setIsCalling] = useState(false);
  const { startCall } = usePeerStore();

  const handleClick = async () => {
    setIsCalling(true);
    startCall('VIDEO');
    await onStartCall?.(targetUserId, 'VIDEO');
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
        <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
      </svg>
      Video Call
    </Button>
  );
};

export default VideoCallButton;

