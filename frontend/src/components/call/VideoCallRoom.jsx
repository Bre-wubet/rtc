/**
 * VideoCallRoom Component
 * Displays the video call interface with participants and controls
 */
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import useWebRTC from '../../hooks/useWebRTC';
import usePeerStore from '../../store/usePeerStore';
import useMediaStore from '../../store/useMediaStore';
import useCallStore from '../../store/useCallStore';
import useAuthStore from '../../store/useAuthStore.js';
import { CALL_TYPE } from '../../utils/constants.js';
import CallControls from './CallControls';
import RoomService from '../../services/RoomService';

const VideoCallRoom = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const [isJoining, setIsJoining] = useState(true);
  const [error, setError] = useState(null);
  
  const { sendOffer } = useWebRTC(roomId);
  const { 
    localStream, remoteStreams, 
    isCallActive, callType,
    setCurrentRoom, startCall, endCall 
  } = usePeerStore();
  
  const { loadAvailableDevices, setAudio, setVideo } = useMediaStore();
  const { currentCall, setCurrentCall } = useCallStore();
  const { user } = useAuthStore();
  const [joinedRoom, setJoinedRoom] = useState(null);

  // Initialize media devices and join room on component mount
  useEffect(() => {
    const setupCall = async () => {
      try {
        setIsJoining(true);
        
        // Load available devices
        await loadAvailableDevices();
        
        // Join the room
        const room = await RoomService.joinRoom(roomId);
        setJoinedRoom(room);
        setCurrentRoom(room.id || roomId);
        
        // Setup connections based on room type
        await RoomService.setupConnectionsByRoomType(room, user?.id, sendOffer);
        
        // Determine call type from peer store or default to current call type
        const activeCallType = callType || currentCall?.callType || CALL_TYPE.VIDEO;
        
        // Start the call with the correct type
        startCall(activeCallType);
        setCurrentCall({
          roomId: room.id,
          roomType: room.type,
          participants: room.participants,
          startTime: new Date(),
          callType: activeCallType
        });
        
        // Enable audio by default
        setAudio(true);
        
        // Enable video only for VIDEO calls
        if (activeCallType === CALL_TYPE.VIDEO) {
          setVideo(true);
        } else {
          setVideo(false); // Voice calls don't need video
        }
        
        setIsJoining(false);
      } catch (err) {
        console.error('Failed to join call:', err);
        setError(err.message || 'Failed to join call');
        setIsJoining(false);
      }
    };
    
    setupCall();
    
    // Cleanup when component unmounts
    return () => {
      if (isCallActive) {
        RoomService.leaveRoom(roomId);
        endCall();
        setCurrentCall(null);
      }
    };
  }, [roomId]);

  const handleEndCall = () => {
    RoomService.leaveRoom(roomId);
    navigate('/dashboard');
  };

  if (isJoining) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-white text-lg">Joining call...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900">
        <div className="text-center p-6 bg-gray-800 rounded-lg shadow-lg max-w-md">
          <svg className="w-12 h-12 text-red-500 mx-auto" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
          <h2 className="mt-4 text-xl font-bold text-white">Call Error</h2>
          <p className="mt-2 text-gray-300">{error}</p>
          <button 
            onClick={() => navigate('/dashboard')} 
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-900">
      {/* Call information */}
      <div className="bg-gray-800 p-4 shadow-md">
        <h1 className="text-white text-xl font-semibold">
          {callType === CALL_TYPE.VOICE ? 'Voice Call' : 'Video Call'}
          {joinedRoom?.name ? ` - ${joinedRoom.name}` : ''}
        </h1>
        <p className="text-gray-400 text-sm">
          {joinedRoom?.participants?.length || 0} participants
        </p>
      </div>

      {/* Video grid - Only show videos for video calls */}
      {callType === CALL_TYPE.VIDEO ? (
        <div className="flex-1 p-4 overflow-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 h-full">
            {/* Local video */}
            {localStream && (
              <div className="relative bg-gray-800 rounded-lg overflow-hidden">
                <video
                  className="w-full h-full object-cover"
                  autoPlay
                  playsInline
                  muted
                  ref={(video) => {
                    if (video) video.srcObject = localStream;
                  }}
                />
                <div className="absolute bottom-2 left-2 bg-gray-900 bg-opacity-75 px-2 py-1 rounded text-white text-sm">
                  You (Local)
                </div>
              </div>
            )}

            {/* Remote videos */}
            {Object.entries(remoteStreams).map(([peerId, stream]) => (
              <div key={peerId} className="relative bg-gray-800 rounded-lg overflow-hidden">
                <video
                  className="w-full h-full object-cover"
                  autoPlay
                  playsInline
                  ref={(video) => {
                    if (video) video.srcObject = stream;
                  }}
                />
                <div className="absolute bottom-2 left-2 bg-gray-900 bg-opacity-75 px-2 py-1 rounded text-white text-sm">
                  {peerId}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Voice call interface - No video */
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-24 h-24 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
              </svg>
            </div>
            <h2 className="text-white text-2xl font-semibold mb-2">Voice Call Active</h2>
            <p className="text-gray-400">Listening for audio...</p>
          </div>
        </div>
      )}

      {/* Call controls */}
      <div className="p-4">
        <CallControls onEndCall={handleEndCall} />
      </div>
    </div>
  );
};

export default VideoCallRoom;