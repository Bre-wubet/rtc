/**
 * VideoCallRoom Component
 * Displays the video call interface with participants and controls
 */
import { useEffect, useState, useRef, useCallback } from 'react';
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
  const localVideoRef = useRef(null);
  const remoteVideoRefs = useRef({});
  
  // Get sendOffer from useWebRTC hook (already memoized in useWebRTC)
  const { sendOffer } = useWebRTC(roomId);
  const { 
    localStream, remoteStreams, 
    isCallActive, callType,
    setCurrentRoom, startCall, endCall 
  } = usePeerStore();
  
  const { loadAvailableDevices, setAudio, setVideo, selectedDevices } = useMediaStore();
  const { initializeStream } = useMediaStream();
  const { currentCall, setCurrentCall } = useCallStore();
  const { user } = useAuthStore();
  const { emit, on, off, isConnected } = useSocketStore();
  const [joinedRoom, setJoinedRoom] = useState(null);
  
  // Log call type on mount and when it changes for debugging
  useEffect(() => {
    console.log('[VideoCallRoom] Component mounted/updated - callType:', callType, 'currentCall?.callType:', currentCall?.callType);
  }, [callType, currentCall?.callType]);

  // Update local video element when stream changes
  useEffect(() => {
    const videoElement = localVideoRef.current;
    if (!videoElement) return;

    if (localStream) {
      // Check if stream has video tracks
      const videoTracks = localStream.getVideoTracks();
      console.log('[VideoCallRoom] Setting local video stream with', videoTracks.length, 'video track(s)');
      
      if (videoTracks.length > 0) {
        videoElement.srcObject = localStream;
        
        // Ensure tracks are enabled
        videoTracks.forEach(track => {
          track.enabled = true;
          console.log('[VideoCallRoom] Video track enabled:', track.label, 'readyState:', track.readyState);
        });
        
        // Play the video
        videoElement.play().catch(err => {
          console.error('[VideoCallRoom] Error playing local video:', err);
        });
      } else {
        console.warn('[VideoCallRoom] Local stream has no video tracks');
        videoElement.srcObject = null;
      }
    } else {
      videoElement.srcObject = null;
    }

    return () => {
      // Cleanup: don't stop tracks, just remove srcObject
      if (videoElement) {
        videoElement.srcObject = null;
      }
    };
  }, [localStream]);

  // Audio elements for remote streams (to support setSinkId for speaker selection)
  const remoteAudioRefs = useRef({});

  // Update remote video elements when streams change
  useEffect(() => {
    Object.entries(remoteStreams).forEach(([peerId, stream]) => {
      const videoElement = remoteVideoRefs.current[peerId];
      if (videoElement && stream) {
        // Only update srcObject if it's different to avoid interrupting play()
        if (videoElement.srcObject !== stream) {
          videoElement.srcObject = stream;
        }
        
        // Ensure video tracks are enabled
        const videoTracks = stream.getVideoTracks();
        videoTracks.forEach(track => {
          track.enabled = true;
        });
        
        // Ensure audio tracks are enabled
        const audioTracks = stream.getAudioTracks();
        audioTracks.forEach(track => {
          track.enabled = true;
        });
        
        // Create or update audio element for speaker output control (setSinkId support)
        // Video elements don't support setSinkId in all browsers, so we use separate audio elements
        // The audio element will handle all audio playback with proper speaker routing
        // Video element will show video only (we'll mute its audio to avoid duplication)
        if (audioTracks.length > 0) {
          let audioElement = remoteAudioRefs.current[peerId];
          if (!audioElement) {
            audioElement = document.createElement('audio');
            audioElement.autoplay = true;
            audioElement.playsInline = true;
            audioElement.style.display = 'none';
            audioElement.setAttribute('data-peer-id', peerId); // For easier identification
            document.body.appendChild(audioElement);
            remoteAudioRefs.current[peerId] = audioElement;
          }
          
          // Set audio stream to audio element (this handles all audio playback)
          if (audioElement.srcObject !== stream) {
            audioElement.srcObject = stream;
          }
          
          // Ensure audio element plays
          if (audioElement.paused) {
            audioElement.play().catch(err => {
              console.warn(`[VideoCallRoom] Audio element play failed for ${peerId}:`, err);
            });
          }
          
          // Mute video element's audio to avoid duplication (audio element handles it)
          // This matches the pattern where audio routing is handled separately
          videoElement.muted = true;
          
          // Apply selected audio output device if available
          const { selectedDevices } = useMediaStore.getState();
          if (selectedDevices?.audioOutput && audioElement.setSinkId) {
            audioElement.setSinkId(selectedDevices.audioOutput).catch(err => {
              console.warn(`[VideoCallRoom] Failed to set audio output for ${peerId}:`, err);
            });
          }
        } else {
          // No audio tracks - video element can play normally (unmuted)
          videoElement.muted = false;
        }
        
        // Play the video only if it's not already playing
        if (videoElement.paused && videoElement.readyState >= 2) {
          const playPromise = videoElement.play();
          if (playPromise !== undefined) {
            playPromise.catch(err => {
              // Ignore AbortError - it happens when srcObject changes during play()
              if (err.name !== 'AbortError') {
                console.error(`[VideoCallRoom] Error playing remote video for ${peerId}:`, err);
              }
            });
          }
        }
      }
    });

    // Cleanup: remove refs for peers that no longer have streams
    Object.keys(remoteVideoRefs.current).forEach(peerId => {
      if (!remoteStreams[peerId]) {
        const videoElement = remoteVideoRefs.current[peerId];
        if (videoElement) {
          // Pause and clear before removing
          videoElement.pause();
          videoElement.srcObject = null;
        }
        delete remoteVideoRefs.current[peerId];
        
        // Clean up audio element
        const audioElement = remoteAudioRefs.current[peerId];
        if (audioElement) {
          audioElement.pause();
          audioElement.srcObject = null;
          if (audioElement.parentNode) {
            audioElement.parentNode.removeChild(audioElement);
          }
          delete remoteAudioRefs.current[peerId];
        }
      }
    });
  }, [remoteStreams]);

  // Step 1: Join room via API and Socket
  useEffect(() => {
    if (!roomId || !isConnected || setupCompleteRef.current || isJoiningRef.current) return;

    const joinRoom = async () => {
      isJoiningRef.current = true;
      try {
        setIsJoining(true);
        
        // Reset setup state when joining a new room
        setupCompleteRef.current = false;
        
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
        
        // Verify call type is set (from button click or currentCall)
        const expectedCallType = callType || currentCall?.callType;
        if (!expectedCallType) {
          console.warn('[VideoCallRoom] No call type set when joining room, will use default');
        } else {
          console.log('[VideoCallRoom] Joining room with call type:', expectedCallType);
        }
        
      } catch (err) {
        console.error('[VideoCallRoom] Failed to join room:', err);
        setError(err.message || 'Failed to join room');
        setIsJoining(false);
        isJoiningRef.current = false;
      }
    };

    joinRoom();
  }, [roomId, isConnected, loadAvailableDevices, emit, setCurrentRoom, callType, currentCall]);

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
      // IMPORTANT: Clean up any existing peer connections before setup
      // This prevents duplicate connections from being created
      const { peers, removePeer } = usePeerStore.getState();
      Object.keys(peers).forEach(userId => {
        console.log(`[VideoCallRoom] Cleaning up existing peer connection for ${userId} before setup`);
        removePeer(userId);
      });
      try {
        // Determine call type from peer store, current call, or default to VIDEO
        // Priority: callType from peerStore > currentCall?.callType > default VIDEO
        let activeCallType = callType;
        
        // If callType is not set in peer store, check currentCall
        if (!activeCallType && currentCall?.callType) {
          // Normalize call type string to constant
          const callTypeStr = currentCall.callType.toString().toUpperCase();
          activeCallType = callTypeStr === 'VOICE' ? CALL_TYPE.VOICE : CALL_TYPE.VIDEO;
        }
        
        // If still not set, default to VIDEO (but log a warning)
        if (!activeCallType) {
          console.warn('[VideoCallRoom] No call type found, defaulting to VIDEO');
          activeCallType = CALL_TYPE.VIDEO;
        }
        
        // Ensure callType is set in peer store (always update to ensure consistency)
        // Compare both the constant and string versions
        const callTypeMatches = callType === activeCallType || 
                                (callType === CALL_TYPE.VOICE && activeCallType === CALL_TYPE.VOICE) ||
                                (callType === CALL_TYPE.VIDEO && activeCallType === CALL_TYPE.VIDEO);
        
        if (!callTypeMatches) {
          console.log('[VideoCallRoom] Updating call type in peer store:', activeCallType === CALL_TYPE.VIDEO ? 'VIDEO' : 'VOICE');
          startCall(activeCallType);
        }
        
        console.log('[VideoCallRoom] Setting up call with type:', activeCallType === CALL_TYPE.VIDEO ? 'VIDEO' : 'VOICE', {
          peerStoreCallType: callType,
          currentCallType: currentCall?.callType,
          resolvedType: activeCallType === CALL_TYPE.VIDEO ? 'VIDEO' : 'VOICE'
        });
        
        // Initialize media stream BEFORE setting up WebRTC
        // Enable audio by default, video only for VIDEO calls
        const shouldEnableVideo = activeCallType === CALL_TYPE.VIDEO;
        console.log('[VideoCallRoom] Setting media preferences - audio: true, video:', shouldEnableVideo);
        setAudio(true);
        setVideo(shouldEnableVideo);
        
        // Force a small delay to ensure media store updates before initializeStream
        // This ensures videoOn state is properly set when initializeStream reads it
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Verify video state before initializing
        const { videoOn: currentVideoOn } = useMediaStore.getState();
        console.log('[VideoCallRoom] Media store state before initializeStream - videoOn:', currentVideoOn, 'should be:', shouldEnableVideo);
        
        // Initialize the actual media stream
        await initializeStream();
        
        // Wait for localStream to be set in the store (with timeout)
        // The store update is synchronous, but we need to ensure it's propagated
        let streamReady = false;
        let streamWaitTime = 0;
        const maxStreamWaitTime = 3000; // 3 seconds max wait
        
        while (!streamReady && streamWaitTime < maxStreamWaitTime) {
          // Check store directly for immediate access
          const currentStream = usePeerStore.getState().localStream;
          if (currentStream && currentStream.getTracks().length > 0) {
            streamReady = true;
            console.log('[VideoCallRoom] Local stream ready with tracks:', currentStream.getTracks().length);
            break;
          }
          await new Promise(resolve => setTimeout(resolve, 100));
          streamWaitTime += 100;
        }
        
        if (!streamReady) {
          // Check one more time from hook
          const finalStream = usePeerStore.getState().localStream;
          if (!finalStream || finalStream.getTracks().length === 0) {
            console.error('[VideoCallRoom] Local stream failed to initialize after timeout');
            throw new Error('Failed to initialize media stream. Please check microphone/camera permissions.');
          }
        }
        
        // Get the stream from store (guaranteed to be set now)
        const readyLocalStream = usePeerStore.getState().localStream;
        
        // Start the call with the correct type (if not already set)
        if (callType !== activeCallType) {
          startCall(activeCallType);
        }
        
        // Update current call info (only if it changed to prevent infinite loop)
        const newCallData = {
          ...currentCall,
          roomId: joinedRoom?.id || roomId,
          roomType: joinedRoom?.type,
          participants: joinedRoom?.participants,
          startTime: currentCall?.startTime || new Date(),
          callType: activeCallType
        };
        
        // Only update if data actually changed
        const callChanged = !currentCall || 
          currentCall.roomId !== newCallData.roomId ||
          currentCall.callType !== newCallData.callType;
        
        if (callChanged) {
          setCurrentCall(newCallData);
        }
        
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
            console.log('[VideoCallRoom] Proceeding with WebRTC setup - other participant may already be in room or will join soon');
            // Still wait a bit for navigation
            await new Promise(resolve => setTimeout(resolve, 800));
          } else {
            console.log('[VideoCallRoom] Other participant confirmed in room, proceeding with WebRTC setup');
          }
        } else {
          // For group calls, shorter wait
          await new Promise(resolve => setTimeout(resolve, 800));
        }
        
        // Setup WebRTC connections based on room type
        // Only after media stream is ready AND participants have had time to join
        // Use the stream we got from the store directly
        if (joinedRoom && user?.id && readyLocalStream) {
          try {
            // Check existing peer connections
            const { peers, removePeer } = usePeerStore.getState();
            const existingPeerIds = Object.keys(peers);
            
            // Validate existing peers - remove invalid/closed connections
            let validPeerCount = 0;
            for (const peerId of existingPeerIds) {
              const peer = peers[peerId];
              if (peer && 
                  peer.connectionState !== 'closed' && 
                  peer.iceConnectionState !== 'closed' &&
                  peer.iceConnectionState !== 'failed') {
                validPeerCount++;
              } else {
                console.log(`[VideoCallRoom] Removing invalid/closed peer connection: ${peerId}`);
                removePeer(peerId);
              }
            }
            
            // Only setup new connections if we don't have valid ones
            if (validPeerCount === 0) {
              console.log('[VideoCallRoom] Setting up new WebRTC connections...');
              await RoomService.setupConnectionsByRoomType(joinedRoom, user.id, sendOffer);
              console.log('[VideoCallRoom] WebRTC connections setup completed');
            } else {
              console.log(`[VideoCallRoom] Valid WebRTC connections already exist (${validPeerCount} peer(s)), skipping setup. Peer IDs:`, existingPeerIds);
            }
          } catch (webrtcErr) {
            console.error('[VideoCallRoom] Error setting up WebRTC connections:', webrtcErr);
            // Don't fail the whole call setup if WebRTC setup fails
            // The connections might still work if offers are received
          }
        } else {
          console.warn('[VideoCallRoom] Cannot setup WebRTC: missing joinedRoom, user.id, or localStream', {
            hasRoom: !!joinedRoom,
            hasUser: !!user?.id,
            hasStream: !!readyLocalStream,
            hookStream: !!localStream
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
    // Dependencies: Only include primitive values that should trigger re-setup
    // otherParticipantReady is handled inside the async function via polling
    // Functions like sendOffer, startCall, setCurrentCall are stable or handled inside
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, socketRoomJoined, user?.id]);

  // Sync local stream tracks with all peer connections when stream changes
  useEffect(() => {
    if (!localStream || !isCallActive) return;

    const updatePeerTracks = () => {
      const { peers } = usePeerStore.getState();
      const currentTracks = localStream.getTracks();
      const currentTrackIds = new Set(currentTracks.map(t => t.id));
      
      Object.entries(peers).forEach(([userId, peerConnection]) => {
        if (peerConnection.signalingState === 'closed' || 
            peerConnection.connectionState === 'closed') {
          return;
        }
        
        // Get existing senders
        const senders = peerConnection.getSenders();
        
        // Remove tracks that are no longer in local stream
        senders.forEach(sender => {
          if (sender.track && !currentTrackIds.has(sender.track.id)) {
            // Track was removed from local stream, remove from peer connection
            peerConnection.removeTrack(sender);
            console.log(`[VideoCallRoom] Removed ${sender.track.kind} track from peer connection for ${userId}`);
          }
        });
        
        // Add or update tracks
        currentTracks.forEach(track => {
          const existingSender = senders.find(
            sender => sender.track && sender.track.id === track.id
          );
          
          if (!existingSender) {
            // Add new track
            peerConnection.addTrack(track, localStream);
            console.log(`[VideoCallRoom] Added ${track.kind} track to existing peer connection for ${userId}`);
          } else if (existingSender.track !== track) {
            // Replace track if it's a different instance
            existingSender.replaceTrack(track).catch(err => {
              console.error(`[VideoCallRoom] Error replacing track for ${userId}:`, err);
            });
          }
        });
      });
    };

    // Update tracks after a short delay to ensure stream is stable
    const timeoutId = setTimeout(updatePeerTracks, 100);
    return () => clearTimeout(timeoutId);
  }, [localStream, isCallActive]);

  // Update audio output for all remote streams when selected device changes
  // This ensures speaker selection works for all remote participants
  // Note: useMediaStore.switchAudioOutput uses querySelectorAll('audio') which will find our audio elements
  useEffect(() => {
    if (selectedDevices?.audioOutput) {
      // Update all audio elements in our refs
      Object.entries(remoteAudioRefs.current).forEach(([peerId, audioElement]) => {
        if (audioElement && audioElement.setSinkId) {
          audioElement.setSinkId(selectedDevices.audioOutput).catch(err => {
            console.warn(`[VideoCallRoom] Failed to update audio output for ${peerId}:`, err);
          });
        }
      });
    }
  }, [selectedDevices?.audioOutput]);

  // Cleanup when component unmounts or roomId changes
  useEffect(() => {
    // Reset state when roomId changes to ensure fresh start
    setupCompleteRef.current = false;
    isJoiningRef.current = false;
    socketRoomJoinedRef.current = false;
    setRoomJoined(false);
    setSocketRoomJoined(false);
    setOtherParticipantReady(false);
    
    return () => {
      // Clean up audio elements
      Object.values(remoteAudioRefs.current).forEach(audioElement => {
        if (audioElement) {
          audioElement.pause();
          audioElement.srcObject = null;
          if (audioElement.parentNode) {
            audioElement.parentNode.removeChild(audioElement);
          }
        }
      });
      remoteAudioRefs.current = {};
      
      // Only cleanup on unmount (when roomId becomes null)
      if (!roomId) {
        if (setupCompleteRef.current || isJoiningRef.current) {
          RoomService.leaveRoom(roomId).catch(() => {});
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

  // Determine call type for display (with fallback)
  const displayCallType = callType || currentCall?.callType || CALL_TYPE.VIDEO;
  const isVoiceCall = displayCallType === CALL_TYPE.VOICE || displayCallType === 'VOICE';
  const isVideoCall = !isVoiceCall;

  return (
    <div className="flex flex-col h-screen bg-gray-900">
      {/* Call information */}
      <div className="bg-gray-800 p-4 shadow-md">
        <h1 className="text-white text-xl font-semibold">
          {isVoiceCall ? 'Voice Call' : 'Video Call'}
          {joinedRoom?.name ? ` - ${joinedRoom.name}` : ''}
        </h1>
        <p className="text-gray-400 text-sm">
          {joinedRoom?.participants?.length || 0} participants
        </p>
      </div>

      {/* Video display - Only show videos for video calls */}
      {isVideoCall ? (
        <div className="flex-1 relative bg-gray-900">
          {/* Main content area - Show participant videos */}
          {Object.keys(remoteStreams).length > 0 ? (
            <div className="p-4 h-full overflow-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 h-full">
                {/* Remote participant videos */}
                {Object.entries(remoteStreams).map(([peerId, stream]) => (
                  <div key={peerId} className="relative bg-gray-800 rounded-lg overflow-hidden min-h-[200px]">
                    <video
                      ref={(video) => {
                        if (video) {
                          remoteVideoRefs.current[peerId] = video;
                          // Set srcObject only if different to avoid interrupting play()
                          if (video.srcObject !== stream) {
                            video.srcObject = stream;
                          }
                          // Audio is handled by separate audio element for speaker routing
                          // Video element is muted to avoid audio duplication
                          const hasAudio = stream.getAudioTracks().length > 0;
                          video.muted = hasAudio; // Mute if audio tracks exist (audio element handles it)
                        }
                      }}
                      className="w-full h-full object-cover"
                      autoPlay
                      playsInline
                      onLoadedMetadata={(e) => {
                        // Ensure video plays when metadata is loaded
                        const video = e.target;
                        const stream = video.srcObject;
                        // Audio is handled by separate audio element if present
                        const hasAudio = stream && stream.getAudioTracks().length > 0;
                        video.muted = hasAudio; // Mute if audio tracks exist (audio element handles it)
                        if (video.paused && video.readyState >= 2) {
                          video.play().catch(err => {
                            if (err.name !== 'AbortError') {
                              console.error(`[VideoCallRoom] Error auto-playing remote video for ${peerId}:`, err);
                            }
                          });
                        }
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
            /* Waiting state when no participants */
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="w-32 h-32 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-16 h-16 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
                  </svg>
                </div>
                <h3 className="text-white text-xl font-semibold mb-2">Video Call Active</h3>
                <p className="text-gray-400">Waiting for participants...</p>
              </div>
            </div>
          )}

          {/* Local video - Small frame in top-left corner (Picture-in-Picture style) */}
          <div className="absolute top-4 left-4 w-48 h-36 md:w-64 md:h-48 rounded-lg overflow-hidden shadow-2xl border-2 border-gray-700 bg-gray-800 z-10">
            <video
              ref={localVideoRef}
              className="w-full h-full object-cover"
              autoPlay
              playsInline
              muted
            />
            <div className="absolute bottom-2 left-2 bg-gray-900 bg-opacity-75 px-2 py-1 rounded text-white text-xs">
              You
            </div>
            {!localStream && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
                  <p className="mt-2 text-gray-400 text-xs">Initializing...</p>
                </div>
              </div>
            )}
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