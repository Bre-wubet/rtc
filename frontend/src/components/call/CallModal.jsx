/**
 * CallModal Component
 * Incoming call modal with sound notifications and visual effects
 */
import { useEffect, useRef } from 'react';
import Modal from '../shared/Modal.jsx';
import Button from '../shared/Button.jsx';
import Avatar from '../shared/Avatar.jsx';
import useCallStore from '../../store/useCallStore.js';
import useNotificationStore from '../../store/useNotificationStore.js';
import { useNavigate } from 'react-router-dom';
import usePeerStore from '../../store/usePeerStore.js';
import { CALL_TYPE } from '../../utils/constants.js';

const CallModal = ({ isOpen, caller, callType, onAccept, onReject }) => {
  const { incomingCall, acceptCall, rejectCall, clearIncomingCall } = useCallStore();
  const { notifyIncomingCall, removeNotification } = useNotificationStore();
  const navigate = useNavigate();
  const { startCall } = usePeerStore();
  const audioRef = useRef(null);
  const notificationIdRef = useRef(null);
  
  const open = isOpen ?? Boolean(incomingCall);
  const call = incomingCall?.call;
  const from = caller || incomingCall?.from;
  const type = callType || call?.callType;

  // Play ringtone when incoming call
  useEffect(() => {
    if (open && from) {
      // Show notification
      notificationIdRef.current = notifyIncomingCall(from, type);
      
      // Play ringtone
      if (audioRef.current) {
        audioRef.current.play().catch((e) => {
          if (e?.name === 'AbortError') {
            // benign: interrupted due to quick unmount/navigation
            return;
          }
          // optional: keep a concise warning for other errors
          console.warn('Could not play ringtone:', e?.message || e);
        });
      }
    }

    return () => {
      // Stop ringtone
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      
      // Remove notification
      if (notificationIdRef.current) {
        removeNotification(notificationIdRef.current);
      }
    };
  }, [open, from, type]);

  const handleAccept = async () => {
    // Stop ringtone
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    
    // Remove notification
    if (notificationIdRef.current) {
      removeNotification(notificationIdRef.current);
    }
    
    // Capture target room and call type before state changes
    const targetRoomId = call?.roomId;
    const targetCallType = (type === 'VIDEO' ? CALL_TYPE.VIDEO : CALL_TYPE.VOICE);

    // Prime peer store with call type for the room UI FIRST
    try {
      startCall(targetCallType);
    } catch (_) {}

    // Accept call in store (updates state)
    if (onAccept) {
      onAccept();
    } else {
      acceptCall();
    }

    // Navigate receiver to the appropriate call page based on call type
    if (targetRoomId) {
      if (type === 'VIDEO') {
        navigate(`/call/video/${targetRoomId}`);
      } else {
        navigate(`/call/voice/${targetRoomId}`);
      }
    } else {
      console.error('No room ID in call object');
    }
  };

  const handleReject = () => {
    // Stop ringtone
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    
    // Remove notification
    if (notificationIdRef.current) {
      removeNotification(notificationIdRef.current);
    }
    
    if (onReject) {
      onReject();
    } else {
      rejectCall();
      clearIncomingCall();
    }
  };

  if (!open || !from) return null;

  return (
    <>
      {/* Ringtone Audio */}
      <audio ref={audioRef} loop>
        <source src="/sounds/ringtone.mp3" type="audio/mpeg" />
        {/* Fallback to system beep if file not available */}
      </audio>

      <Modal
        isOpen={open}
        onClose={handleReject}
        size="sm"
        className="z-50"
      >
        <div className="text-center p-6">
          {/* Pulsing avatar */}
          <div className="relative inline-block mb-4">
            <div className="absolute inset-0 animate-ping">
              <div className="w-24 h-24 rounded-full bg-blue-400 opacity-75"></div>
            </div>
            <Avatar
              src={from?.avatarUrl}
              name={from?.name || from?.username}
              size="xl"
              className="relative"
              status="IN_CALL"
            />
          </div>
          
          {/* Caller info */}
          <h3 className="text-xl font-semibold mb-2">
            {from?.name || from?.username}
          </h3>
          <p className="text-gray-600 mb-2">
            Incoming {type === 'VIDEO' ? 'Video' : 'Voice'} Call
          </p>
          
          {/* Ringing indicator */}
          <div className="flex items-center justify-center gap-2 mb-6">
            <div className="flex gap-1">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
            <span className="text-sm text-gray-500">Ringing...</span>
          </div>
          
          {/* Action buttons */}
          <div className="flex space-x-4 justify-center">
            {/* Reject button */}
            <button
              onClick={handleReject}
              className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 transition-colors flex items-center justify-center group"
              aria-label="Reject call"
            >
              <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
              </svg>
            </button>
            
            {/* Accept button */}
            <button
              onClick={handleAccept}
              className="w-16 h-16 rounded-full bg-green-500 hover:bg-green-600 transition-colors flex items-center justify-center animate-pulse-slow group"
              aria-label="Accept call"
            >
              <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
              </svg>
            </button>
          </div>
          
          {/* Labels */}
          <div className="flex justify-center gap-8 mt-3 text-xs text-gray-500">
            <span>Decline</span>
            <span>Accept</span>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default CallModal;

