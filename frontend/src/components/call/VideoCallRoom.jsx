/**
 * VideoCallRoom Component
 * Dedicated component for active video/voice calls
 * Handles both one-to-one and many-to-many calls
 */
import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import useAuthStore from '../../store/useAuthStore.js';
import { useMediaStream } from '../../hooks/useMediaStream.js';
import { useWebRTC } from '../../hooks/useWebRTC.js';
import useSocketStore from '../../store/useSocketStore.js';
import usePeerStore from '../../store/usePeerStore.js';
import useCallStore from '../../store/useCallStore.js';
import useMediaStore from '../../store/useMediaStore.js';
import { SOCKET_EVENTS, CALL_TYPE } from '../../utils/constants.js';
import VideoGrid from '../video/VideoGrid.jsx';
import ControlsBar from '../video/ControlsBar.jsx';
import AppLayout from '../layout/AppLayout.jsx';
import roomApi from '../../api/roomApi.js';

const VideoCallRoom = () => {
  const navigate = useNavigate();
  const { roomId } = useParams();
  const { user } = useAuthStore();
  const { emit, on, off } = useSocketStore();
  const { currentCall } = useCallStore();
  const {
    localStream,
    remoteStreams,
    peers,
    isCallActive,
    callType,
    isReconnecting,
    connectionQuality,
    setCurrentRoom,
    startCall,
    endCall,
  } = usePeerStore();
  const { audioOn, videoOn, toggleAudio, toggleVideo, loadAvailableDevices, screenSharing, toggleScreenShare } = useMediaStore();
  const { localStream: mediaStream, initializeStream, toggleAudio: toggleMediaAudio, toggleVideo: toggleMediaVideo } = useMediaStream();
  const { sendOffer } = useWebRTC(roomId || currentCall?.roomId);
  
  // Store sendOffer in ref to avoid dependency issues
  useEffect(() => {
    sendOfferRef.current = sendOffer;
  }, [sendOffer]);
  
  const [participants, setParticipants] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [roomData, setRoomData] = useState(null);
  const participantsRef = useRef(new Map());
  const hasInitializedRef = useRef(false);
  const sentOffersRef = useRef(new Set()); // Track which users we've sent offers to
  const syncedStreamTracksRef = useRef(new Set()); // Track synced track IDs
  const sendOfferRef = useRef(null); // Store sendOffer function reference
  const callRoomId = roomId || currentCall?.roomId;
  const activeCallType = callType || currentCall?.callType;

  // Initialize call when component mounts
  useEffect(() => {
    if (!callRoomId || hasInitializedRef.current) return;

    const initializeCall = async () => {
      try {
        setIsLoading(true);
        setError(null);
        hasInitializedRef.current = true;

        // Set current room in peer store
        setCurrentRoom(callRoomId);

        // Load available devices first
        await loadAvailableDevices();

        // Set media state based on call type BEFORE initializing stream
        const wantVideo = activeCallType === CALL_TYPE.VIDEO;
        const { setVideo, setAudio } = useMediaStore.getState();
        
        // For voice calls, ensure video is off; for video calls, ensure video is on
        setVideo(wantVideo);
        setAudio(true); // Always enable audio for calls

        // Small delay to ensure state is updated
        await new Promise(resolve => setTimeout(resolve, 100));

        // Initialize local stream (this will use the correct videoOn state)
        await initializeStream();

        // Verify stream was created
        const stream = usePeerStore.getState().localStream || mediaStream;
        if (!stream || stream.getTracks().length === 0) {
          console.warn('[VideoCallRoom] No tracks in stream after initialization');
        } else {
          console.log('[VideoCallRoom] Stream initialized with tracks:', {
            audio: stream.getAudioTracks().length,
            video: stream.getVideoTracks().length,
            callType: activeCallType,
          });
        }

        // Join the room (only once)
        try {
          await roomApi.joinRoom(callRoomId);
          emit(SOCKET_EVENTS.JOIN_ROOM, { roomId: callRoomId });
        } catch (e) {
          console.warn('Room join error (may already be joined):', e);
          // Still try socket join even if API fails
          emit(SOCKET_EVENTS.JOIN_ROOM, { roomId: callRoomId });
        }

        // Start call in peer store
        if (!isCallActive) {
          startCall(activeCallType || CALL_TYPE.VIDEO);
        }

        setIsLoading(false);
      } catch (err) {
        console.error('Error initializing call:', err);
        setError(err.message || 'Failed to initialize call');
        setIsLoading(false);
      }
    };

    initializeCall();

    return () => {
      hasInitializedRef.current = false;
      // Clear refs when leaving/remounting
      sentOffersRef.current.clear();
      syncedStreamTracksRef.current.clear();
    };
  }, [callRoomId, activeCallType, setCurrentRoom, startCall, isCallActive]); // Removed unstable dependencies

  // Handle room joined event
  useEffect(() => {
    if (!callRoomId) return;

    const handleRoomJoined = (data) => {
      const room = data?.room;
      if (room && room.id === callRoomId) {
        setRoomData(room);
        
        // Initialize participants from room data
        const serverParticipants = (room.participants || []).map((p) => ({
          id: p.user?.id || p.id,
          userId: p.user?.id || p.id,
          name: p.user?.username || p.username || 'Unknown',
          avatarUrl: p.user?.avatarUrl || p.avatarUrl,
          status: p.status || 'ONLINE',
          isMuted: p.muted || false,
          videoOff: !p.videoOn || false,
          stream: null, // Will be set when remote stream arrives
        }));

        // Update participants ref and state (only if changed)
        let hasChanges = false;
        serverParticipants.forEach((p) => {
          const existing = participantsRef.current.get(p.userId);
          if (!existing || existing.name !== p.name) {
            participantsRef.current.set(p.userId, p);
            hasChanges = true;
          }
        });
        
        if (hasChanges) {
          setParticipants(Array.from(participantsRef.current.values()));
        }
      }
    };

    on(SOCKET_EVENTS.ROOM_JOINED, handleRoomJoined);
    return () => off(SOCKET_EVENTS.ROOM_JOINED, handleRoomJoined);
  }, [callRoomId, on, off]);

  // Handle participant joined
  useEffect(() => {
    if (!callRoomId) return;

    const handleParticipantJoined = (data) => {
      const p = data?.participant;
      if (!p || data.roomId !== callRoomId) return;

      const userId = p.user?.id || p.id;
      if (!userId || userId === user?.id) return; // Skip self

      const existingParticipant = participantsRef.current.get(userId);
      const participant = {
        id: userId,
        userId,
        name: p.user?.username || p.username || 'Unknown',
        avatarUrl: p.user?.avatarUrl || p.avatarUrl,
        status: p.status || 'ONLINE',
        isMuted: p.muted || false,
        videoOff: !p.videoOn || false,
        stream: existingParticipant?.stream || null,
      };

      // Only update if changed
      if (!existingParticipant || existingParticipant.name !== participant.name) {
        participantsRef.current.set(userId, participant);
        setParticipants(Array.from(participantsRef.current.values()));
      }

      // Send offer to new participant if we have a local stream (only if not already sent)
      const { localStream: currentLocalStream } = usePeerStore.getState();
      const activeStream = currentLocalStream || mediaStream;
      if (activeStream && activeStream.getTracks().length > 0 && !sentOffersRef.current.has(userId)) {
        sentOffersRef.current.add(userId);
        setTimeout(() => {
          if (sendOfferRef.current) {
            sendOfferRef.current(userId);
          }
        }, 1000); // Small delay to ensure participant is ready
      }
    };

    on(SOCKET_EVENTS.PARTICIPANT_JOINED, handleParticipantJoined);
    return () => off(SOCKET_EVENTS.PARTICIPANT_JOINED, handleParticipantJoined);
  }, [callRoomId, user?.id, on, off]); // Removed localStream, sendOffer from dependencies

  // Handle participant left
  useEffect(() => {
    const handleParticipantLeft = (data) => {
      const userId = data?.userId;
      if (!userId || !callRoomId) return;

      participantsRef.current.delete(userId);
      setParticipants(Array.from(participantsRef.current.values()));
    };

    on(SOCKET_EVENTS.PARTICIPANT_LEFT, handleParticipantLeft);
    return () => off(SOCKET_EVENTS.PARTICIPANT_LEFT, handleParticipantLeft);
  }, [callRoomId, on, off]);

  // Sync remote streams with participants (only update when streams actually change)
  useEffect(() => {
    if (!remoteStreams || Object.keys(remoteStreams).length === 0) {
      return;
    }

    let hasChanges = false;
    // Update participants with remote streams
    Object.entries(remoteStreams).forEach(([userId, stream]) => {
      const existing = participantsRef.current.get(userId);
      if (existing && existing.stream !== stream) {
        const updated = { ...existing, stream };
        participantsRef.current.set(userId, updated);
        hasChanges = true;
      }
    });

    // Only update state if there were actual changes
    if (hasChanges) {
      setParticipants(Array.from(participantsRef.current.values()));
    }
  }, [remoteStreams]);

  // Add current user to participants with local stream (only update when actually changed)
  useEffect(() => {
    if (!user) return;

    const currentLocalStream = localStream || mediaStream;
    const currentUserParticipant = {
      userId: user.id,
      id: user.id,
      name: user.username,
      avatarUrl: user.avatarUrl,
      stream: currentLocalStream || null,
      isMuted: !audioOn,
      videoOff: !videoOn,
      status: 'ONLINE',
      isSelf: true,
    };

    // Only update if stream or media state changed
    const existing = participantsRef.current.get(user.id);
    const streamChanged = existing?.stream !== currentUserParticipant.stream;
    const mediaStateChanged = existing?.isMuted !== currentUserParticipant.isMuted || 
                              existing?.videoOff !== currentUserParticipant.videoOff;

    if (!existing || streamChanged || mediaStateChanged) {
      participantsRef.current.set(user.id, currentUserParticipant);
      setParticipants(Array.from(participantsRef.current.values()));
    }
  }, [user?.id, localStream, mediaStream, audioOn, videoOn]); // Use user?.id instead of user object

  // Send offers to existing participants when local stream is ready (only once per user)
  useEffect(() => {
    const activeStream = localStream || mediaStream;
    if (!activeStream || activeStream.getTracks().length === 0) return;
    if (!callRoomId) return;

    // Get all participant IDs except self
    const otherParticipants = Array.from(participantsRef.current.values())
      .filter((p) => p.userId !== user?.id && p.userId)
      .map((p) => p.userId);

    if (otherParticipants.length === 0) return;

    // Send offers to all other participants (only if we haven't sent already)
    const { peers: currentPeers } = usePeerStore.getState();
    otherParticipants.forEach((userId) => {
      // Only send offer if we haven't sent one already and don't have an active connection
      if (!sentOffersRef.current.has(userId)) {
        const peer = currentPeers[userId];
        if (!peer || 
            peer.signalingState === 'closed' || 
            peer.iceConnectionState === 'closed') {
        sentOffersRef.current.add(userId);
        setTimeout(() => {
          if (sendOfferRef.current) {
            sendOfferRef.current(userId);
          }
        }, 500);
        }
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [callRoomId, user?.id]); // Only run when roomId or user changes, not on every stream/peer change

  // Clean up closed peers periodically
  useEffect(() => {
    const cleanupInterval = setInterval(() => {
      const { cleanupClosedPeers } = usePeerStore.getState();
      cleanupClosedPeers();
    }, 5000); // Check every 5 seconds

    return () => clearInterval(cleanupInterval);
  }, []);

  // Sync local stream changes to peer connections (only when stream tracks actually change)
  useEffect(() => {
    // Use the stream from peer store (which is set by useMediaStream) or fallback to mediaStream
    const activeStream = localStream || mediaStream;
    if (!activeStream || activeStream.getTracks().length === 0) return;

    // Get current track IDs
    const currentTrackIds = new Set(activeStream.getTracks().map(t => t.id));
    
    // Check if tracks have actually changed by comparing IDs
    const previousTrackIds = syncedStreamTracksRef.current;
    const tracksChanged = previousTrackIds.size !== currentTrackIds.size || 
      Array.from(currentTrackIds).some(id => !previousTrackIds.has(id));

    if (!tracksChanged && previousTrackIds.size > 0) {
      // Tracks haven't changed, skip update
      return;
    }

    // Update synced track IDs
    syncedStreamTracksRef.current = currentTrackIds;

    // When local stream changes, update all peer connections
    Object.entries(peers).forEach(([userId, peerConnection]) => {
      // Skip closed or invalid connections
      if (
        !peerConnection ||
        peerConnection.signalingState === 'closed' ||
        peerConnection.iceConnectionState === 'closed' ||
        peerConnection.connectionState === 'closed'
      ) {
        return;
      }

      try {
        const currentSenders = peerConnection.getSenders();
        const localTracks = activeStream.getTracks();

        localTracks.forEach((track) => {
          const existingSender = currentSenders.find(
            (sender) => sender.track && sender.track.kind === track.kind
          );

          if (existingSender) {
            // Update existing track only if track ID changed
            if (existingSender.track?.id !== track.id) {
              existingSender.replaceTrack(track).catch((err) => {
                console.error(`[VideoCallRoom] Error replacing ${track.kind} track for ${userId}:`, err);
              });
            }
          } else {
            // Only add track if connection is in a valid state and we haven't added this track yet
            if (
              peerConnection.signalingState !== 'closed' &&
              peerConnection.iceConnectionState !== 'closed' &&
              peerConnection.connectionState !== 'closed'
            ) {
              try {
                peerConnection.addTrack(track, activeStream);
              } catch (err) {
                console.error(`[VideoCallRoom] Error adding ${track.kind} track for ${userId}:`, err);
                // If addTrack fails, the connection might be invalid - clean it up
                if (err.name === 'InvalidStateError') {
                  const { removePeer } = usePeerStore.getState();
                  removePeer(userId);
                }
              }
            }
          }
        });
      } catch (error) {
        console.error(`[VideoCallRoom] Error updating tracks for ${userId}:`, error);
        // If there's an error, the connection might be invalid
        if (error.name === 'InvalidStateError') {
          const { removePeer } = usePeerStore.getState();
          removePeer(userId);
        }
      }
    });
  }, [localStream, mediaStream, peers]);

  // Ensure localStream from usePeerStore is synced when mediaStream changes (only once)
  useEffect(() => {
    if (mediaStream && mediaStream !== localStream && mediaStream.getTracks().length > 0) {
      const { setLocalStream } = usePeerStore.getState();
      // Only update if tracks are different
      const currentTracks = localStream?.getTracks().map(t => t.id).sort().join(',') || '';
      const newTracks = mediaStream.getTracks().map(t => t.id).sort().join(',');
      
      if (currentTracks !== newTracks) {
        setLocalStream(mediaStream);
        console.log('[VideoCallRoom] Synced mediaStream to peerStore localStream');
        // Reset synced tracks ref when stream changes
        syncedStreamTracksRef.current = new Set();
      }
    }
  }, [mediaStream, localStream]);

  // Handle audio toggle
  const handleToggleAudio = useCallback(() => {
    toggleMediaAudio();
    toggleAudio();

    // Emit media state change
    if (callRoomId) {
      emit(SOCKET_EVENTS.MEDIA_TOGGLE, {
        roomId: callRoomId,
        audioOn: !audioOn,
        videoOn,
      });
    }
  }, [audioOn, videoOn, callRoomId, toggleMediaAudio, toggleAudio, emit]);

  // Handle video toggle
  const handleToggleVideo = useCallback(async () => {
    await toggleMediaVideo();
    toggleVideo();

    // Emit media state change
    if (callRoomId) {
      emit(SOCKET_EVENTS.MEDIA_TOGGLE, {
        roomId: callRoomId,
        audioOn,
        videoOn: !videoOn,
      });
    }
  }, [audioOn, videoOn, callRoomId, toggleMediaVideo, toggleVideo, emit]);

  // Handle screen share
  const handleScreenShare = useCallback(async () => {
    await toggleScreenShare();
  }, [toggleScreenShare]);

  // Handle hang up
  const handleHangUp = useCallback(async () => {
    try {
      // End call in peer store (this will close all connections)
      endCall();

      // End call in call store
      if (currentCall) {
        useCallStore.getState().endCall('COMPLETED');
      }

      // Leave room
      if (callRoomId) {
        emit(SOCKET_EVENTS.LEAVE_ROOM, { roomId: callRoomId });
        try {
          await roomApi.leaveRoom(callRoomId);
        } catch (e) {
          console.warn('Error leaving room:', e);
        }
      }

      // Navigate back
      navigate(-1);
    } catch (err) {
      console.error('Error hanging up:', err);
      // Navigate back anyway
      navigate(-1);
    }
  }, [callRoomId, currentCall, endCall, emit, navigate]);

  // Handle device switching
  const handleSwitchMic = useCallback(async () => {
    // Device switching is handled by useMediaStore and usePeerStore
    // This is just a placeholder for UI
    const devices = await loadAvailableDevices();
    if (devices && devices.audioInputs.length > 1) {
      // Could show a device selection modal here
      console.log('Switch microphone - implement device selection UI');
    }
  }, [loadAvailableDevices]);

  const handleSwitchCamera = useCallback(async () => {
    const devices = await loadAvailableDevices();
    if (devices && devices.videoInputs.length > 1) {
      // Could show a device selection modal here
      console.log('Switch camera - implement device selection UI');
    }
  }, [loadAvailableDevices]);

  // Get unique participants (deduplicate by userId)
  const uniqueParticipants = useMemo(() => {
    const seen = new Set();
    return participants.filter((p) => {
      const id = p.userId || p.id;
      if (!id || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }, [participants]);

  // Show loading state
  if (isLoading) {
    return (
      <AppLayout fullBleed>
        <div className="flex items-center justify-center h-full bg-gray-900">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className="text-white text-lg">Connecting to call...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  // Show error state
  if (error) {
    return (
      <AppLayout fullBleed>
        <div className="flex flex-col items-center justify-center h-full bg-gray-900">
          <div className="text-red-500 text-xl mb-4">{error}</div>
          <button
            onClick={handleHangUp}
            className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            Leave Call
          </button>
        </div>
      </AppLayout>
    );
  }

  // Main call UI
  return (
    <AppLayout fullBleed>
      <div className="h-full flex flex-col bg-gray-900 overflow-hidden">
        {/* Call Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800 bg-gray-900/90 backdrop-blur z-10">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="font-semibold truncate text-white text-sm sm:text-base">
              {roomData?.name || `Call: ${callRoomId?.substring(0, 8)}...`}
            </div>
            {activeCallType && (
              <span className="hidden sm:inline-flex px-2 py-0.5 text-xs rounded-full bg-blue-600 text-white">
                {activeCallType === CALL_TYPE.VIDEO ? 'Video Call' : 'Voice Call'}
              </span>
            )}
            {uniqueParticipants.length > 0 && (
              <span className="hidden sm:inline-flex items-center gap-1 text-xs text-gray-400">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
                </svg>
                {uniqueParticipants.length}
              </span>
            )}
          </div>
          {isReconnecting && (
            <div className="flex items-center gap-2 text-yellow-500 text-xs sm:text-sm">
              <div className="animate-pulse w-2 h-2 bg-yellow-500 rounded-full"></div>
              Reconnecting...
            </div>
          )}
        </div>

        {/* Video Grid */}
        <div className="flex-1 p-2 sm:p-4 min-h-0 overflow-hidden">
          <div className="h-full w-full rounded-xl bg-gray-950 overflow-hidden">
            <VideoGrid participants={uniqueParticipants} />
          </div>
        </div>

        {/* Controls Bar */}
        <div className="pb-4 px-4">
          <ControlsBar
            audioOn={audioOn}
            videoOn={videoOn}
            onToggleAudio={handleToggleAudio}
            onToggleVideo={handleToggleVideo}
            onHangUp={handleHangUp}
            onShareScreen={handleScreenShare}
            onSwitchMic={handleSwitchMic}
            onSwitchCamera={handleSwitchCamera}
            isReconnecting={isReconnecting}
            connectionQuality={connectionQuality}
          />
        </div>
      </div>
    </AppLayout>
  );
};

export default VideoCallRoom;