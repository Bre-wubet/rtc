/**
 * VideoCallRoom Component
 * Displays the video call interface with participants and controls
 */
import { useEffect, useState, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import useWebRTC from '../../hooks/useWebRTC';
import usePeerStore from '../../store/usePeerStore';
import useMediaStore from '../../store/useMediaStore';
import useCallStore from '../../store/useCallStore';
import useAuthStore from '../../store/useAuthStore.js';
import useSocketStore from '../../store/useSocketStore.js';
import { useMediaStream } from '../../hooks/useMediaStream.js';
import { CALL_TYPE, SOCKET_EVENTS } from '../../utils/constants.js';
import CallControls from './CallControls';
import RoomService from '../../services/RoomService';
import roomApi from '../../api/roomApi.js';

const VideoCallRoom = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const [isJoining, setIsJoining] = useState(true);
  const [error, setError] = useState(null);
  const [roomJoined, setRoomJoined] = useState(false);
  const [socketRoomJoined, setSocketRoomJoined] = useState(false);
  const setupCompleteRef = useRef(false);
  const isJoiningRef = useRef(false);
  const devicesLoadedRef = useRef(false);
  const socketRoomJoinedRef = useRef(false);
  
  const { sendOffer } = useWebRTC(roomId);
  const { 
    localStream, remoteStreams, 
    isCallActive, callType,
    setCurrentRoom, startCall, endCall 
  } = usePeerStore();
  
  const { loadAvailableDevices, setAudio, setVideo } = useMediaStore();
  const { initializeStream } = useMediaStream();
  const { currentCall, setCurrentCall } = useCallStore();
  const { user } = useAuthStore();
  const { emit, on, off, isConnected } = useSocketStore();
  const [joinedRoom, setJoinedRoom] = useState(null);

  // Step 1: Join room via API and Socket
  useEffect(() => {
    if (!roomId || !isConnected || setupCompleteRef.current || isJoiningRef.current) return;

    const joinRoom = async () => {
      isJoiningRef.current = true;
      try {
        setIsJoining(true);
        
        // Load available devices first (only once)
        if (!devicesLoadedRef.current) {
          await loadAvailableDevices();
          devicesLoadedRef.current = true;
        }
        
        // Join room via API (RoomService handles socket join internally)
        const room = await RoomService.joinRoom(roomId);
        
        if (!room || !room.id) {
          throw new Error('Invalid room data received');
        }
        
        setJoinedRoom(room);
        setCurrentRoom(room.id || roomId);
        setRoomJoined(true);
        
        // RoomService already emitted JOIN_ROOM, but ensure it's sent
        // This is redundant but ensures socket join happens
        if (isConnected) {
          emit(SOCKET_EVENTS.JOIN_ROOM, { roomId });
        }
        
      } catch (err) {
        console.error('[VideoCallRoom] Failed to join room:', err);
        setError(err.message || 'Failed to join room');
        setIsJoining(false);
        isJoiningRef.current = false;
      }
    };

    joinRoom();
  }, [roomId, isConnected, loadAvailableDevices, emit, setCurrentRoom]);

  // Step 2: Wait for socket room confirmation
  useEffect(() => {
    if (!roomId || !roomJoined || socketRoomJoinedRef.current) return;

    const handleRoomJoined = (payload) => {
      if (payload?.room?.id === roomId || payload?.roomId === roomId) {
        if (!socketRoomJoinedRef.current) {
          socketRoomJoinedRef.current = true;
          setSocketRoomJoined(true);
        }
      }
    };

    // Listen for room joined confirmation
    on(SOCKET_EVENTS.ROOM_JOINED, handleRoomJoined);
    
    // Fallback: if room joined event doesn't come, wait a bit and assume joined
    const timeout = setTimeout(() => {
      if (!socketRoomJoinedRef.current) {
        console.warn('[VideoCallRoom] ROOM_JOINED event not received, proceeding anyway');
        socketRoomJoinedRef.current = true;
        setSocketRoomJoined(true);
      }
    }, 2000);

    return () => {
      off(SOCKET_EVENTS.ROOM_JOINED, handleRoomJoined);
      clearTimeout(timeout);
    };
  }, [roomId, roomJoined, on, off]);

  // Track when other participants join for ONE_TO_ONE calls
  const [otherParticipantReady, setOtherParticipantReady] = useState(false);

  // Listen for participant joined events
  useEffect(() => {
    if (!roomId || !socketRoomJoined) return;

    const handleParticipantJoined = (data) => {
      const participant = data?.participant;
      if (!participant) return;
      
      // Try multiple possible property paths
      const participantUserId = participant.user?.id || 
                                participant.user?.userId || 
                                participant.userId || 
                                participant.id;
      
      // For ONE_TO_ONE calls, mark when the other participant joins
      if (joinedRoom?.type === 'ONE_TO_ONE' && participantUserId && participantUserId !== user?.id) {
        console.log('[VideoCallRoom] Other participant joined, ready for WebRTC:', participantUserId);
        setOtherParticipantReady(true);
      }
    };

    on(SOCKET_EVENTS.PARTICIPANT_JOINED, handleParticipantJoined);
    
    return () => {
      off(SOCKET_EVENTS.PARTICIPANT_JOINED, handleParticipantJoined);
    };
  }, [roomId, socketRoomJoined, user, joinedRoom, on, off]);

  // Step 3: Initialize media stream and setup WebRTC once both room joins are complete
  useEffect(() => {
    if (!roomId || !socketRoomJoined || !user || setupCompleteRef.current) return;

    const setupCall = async () => {
      try {
        // Determine call type from peer store or current call
        const activeCallType = callType || currentCall?.callType || CALL_TYPE.VIDEO;
        
        // Initialize media stream BEFORE setting up WebRTC
        // Enable audio by default, video only for VIDEO calls
        setAudio(true);
        setVideo(activeCallType === CALL_TYPE.VIDEO);
        
        // Initialize the actual media stream
        await initializeStream();
        
        // Wait a bit for stream to be ready
        await new Promise(resolve => setTimeout(resolve, 300));
        
        // Start the call with the correct type
        startCall(activeCallType);
        
        // Update current call info
        setCurrentCall({
          ...currentCall,
          roomId: joinedRoom?.id || roomId,
          roomType: joinedRoom?.type,
          participants: joinedRoom?.participants,
          startTime: new Date(),
          callType: activeCallType
        });
        
        // For ONE_TO_ONE calls, wait for other participant to join
        // For other room types, wait a shorter time
        const roomType = joinedRoom?.type;
        if (roomType === 'ONE_TO_ONE') {
          // Wait up to 3 seconds for other participant to join socket room
          let waited = 0;
          while (!otherParticipantReady && waited < 3000) {
            await new Promise(resolve => setTimeout(resolve, 200));
            waited += 200;
          }
          
          // If still not ready, proceed anyway (participant might already be in room)
          if (!otherParticipantReady) {
            console.warn('[VideoCallRoom] Proceeding with WebRTC setup without participant join event');
            // Still wait a bit for navigation
            await new Promise(resolve => setTimeout(resolve, 800));
          }
        } else {
          // For group calls, shorter wait
          await new Promise(resolve => setTimeout(resolve, 800));
        }
        
        // Setup WebRTC connections based on room type
        // Only after media stream is ready AND participants have had time to join
        if (joinedRoom && user?.id && localStream) {
          try {
            await RoomService.setupConnectionsByRoomType(joinedRoom, user.id, sendOffer);
            console.log('[VideoCallRoom] WebRTC connections setup completed');
          } catch (webrtcErr) {
            console.error('[VideoCallRoom] Error setting up WebRTC connections:', webrtcErr);
            // Don't fail the whole call setup if WebRTC setup fails
            // The connections might still work if offers are received
          }
        } else {
          console.warn('[VideoCallRoom] Cannot setup WebRTC: missing joinedRoom, user.id, or localStream', {
            hasRoom: !!joinedRoom,
            hasUser: !!user?.id,
            hasStream: !!localStream
          });
        }
        
        setupCompleteRef.current = true;
        setIsJoining(false);
      } catch (err) {
        console.error('Failed to setup call:', err);
        setError(err.message || 'Failed to setup call');
        setIsJoining(false);
      }
    };
    
    setupCall();
  }, [roomId, socketRoomJoined, user, callType, currentCall, joinedRoom, otherParticipantReady, initializeStream, setAudio, setVideo, startCall, setCurrentCall, sendOffer]);

  // Cleanup when component unmounts or roomId changes
  useEffect(() => {
    return () => {
      if (setupCompleteRef.current || isJoiningRef.current) {
        if (roomId) {
          RoomService.leaveRoom(roomId).catch(() => {});
        }
        endCall();
        setCurrentCall(null);
        setupCompleteRef.current = false;
        isJoiningRef.current = false;
        devicesLoadedRef.current = false;
        socketRoomJoinedRef.current = false;
        setRoomJoined(false);
        setSocketRoomJoined(false);
        setOtherParticipantReady(false);
      }
    };
  }, [roomId, endCall, setCurrentCall]);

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