/**
 * Room Page
 * Main WebRTC room interface
 */
import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore.js';
import { useMediaStream } from '../hooks/useMediaStream.js';
import { useChat } from '../hooks/useChat.js';
import useSocketStore from '../store/useSocketStore.js';
import { SOCKET_EVENTS, CALL_TYPE } from '../utils/constants.js';
import usePeerStore from '../store/usePeerStore.js';
import useCallStore from '../store/useCallStore.js';
import VideoGrid from '../components/video/VideoGrid.jsx';
import ControlsBar from '../components/video/ControlsBar.jsx';
import ChatPanel from '../components/chat/ChatPanel.jsx';

import VideoCallRoom from '../components/call/VideoCallRoom.jsx';
import roomApi from '../api/roomApi.js';
import AppLayout from '../components/layout/AppLayout.jsx';
import { 
  InviteParticipantsModal,
  RoomDetailsPanel,
  ParticipantsList 
} from '../components/room/index.js';

const Room = () => {
  const { roomId } = useParams();
  const { user } = useAuthStore();
  const { localStream, audioOn, videoOn, toggleAudio, toggleVideo, initializeStream } = useMediaStream();
  const { isReconnecting, connectionQuality, callType, isCallActive } = usePeerStore();
  const { currentCall } = useCallStore();
  const { messages, sendMessage } = useChat(roomId);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [room, setRoom] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const participantsRef = useRef([]);
  const setParticipantsSafe = (updater) => {
    setParticipants((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      participantsRef.current = next;
      return next;
    });
  };
  const { emit, on, off } = useSocketStore();
  
  // If a call becomes active, ensure we don't block on local room loading spinner
  useEffect(() => {
    if (isCallActive || (currentCall && (callType === CALL_TYPE.VIDEO || callType === CALL_TYPE.VOICE))) {
      setIsLoading(false);
    }
  }, [isCallActive, currentCall, callType]);

  // Ensure participants are unique by userId to avoid duplicate keys/rendering
  const uniqueParticipants = useMemo(() => {
    const seen = new Set();
    return (participants || []).filter((p) => {
      const id = p?.user?.id || p.userId || p.id;
      if (!id) return false;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }, [participants]);

  useEffect(() => {
    initializeStream();
  }, [initializeStream]);

  // Ensure backend join + socket join on mount; hydrate participants from server payloads
  const hasJoinedRef = useRef(false);
  const isJoiningRef = useRef(false);
  const currentRoomIdRef = useRef(null);
  const listenersSetupRef = useRef(false);
  
  useEffect(() => {
    if (!roomId) return;
    // If a call is already active or being set up, let VideoCallRoom manage room joining
    // Check both peer store call state and call store state
    if (isCallActive || currentCall || callType === CALL_TYPE.VIDEO || callType === CALL_TYPE.VOICE) {
      return;
    }
    
    // If already joined this room and not currently joining, don't rejoin
    if (hasJoinedRef.current && currentRoomIdRef.current === roomId && !isJoiningRef.current) return;
    
    // If already joining, don't start another join
    if (isJoiningRef.current && currentRoomIdRef.current === roomId) return;
    
    // If roomId changed, clean up previous room first
    if (currentRoomIdRef.current && currentRoomIdRef.current !== roomId && listenersSetupRef.current) {
      // Remove old listeners before switching rooms
      const oldRoomId = currentRoomIdRef.current;
      emit(SOCKET_EVENTS.LEAVE_ROOM, { roomId: oldRoomId });
      roomApi.leaveRoom(oldRoomId).catch(() => {});
      
      // Remove all event listeners to prevent stale handlers
      off(SOCKET_EVENTS.ROOM_JOINED);
      off(SOCKET_EVENTS.PARTICIPANT_JOINED);
      off(SOCKET_EVENTS.PARTICIPANT_LEFT);
      off(SOCKET_EVENTS.PARTICIPANTS_ADDED);
      off(SOCKET_EVENTS.ROOM_UPDATED);
      
      hasJoinedRef.current = false;
      listenersSetupRef.current = false;
    }
    
    // Mark as joining to prevent duplicate joins
    isJoiningRef.current = true;
    currentRoomIdRef.current = roomId;
    setIsLoading(true);
    
    const doJoin = async () => {
      try {
        await roomApi.joinRoom(roomId);
        emit(SOCKET_EVENTS.JOIN_ROOM, { roomId });
        hasJoinedRef.current = true;
      } catch (e) {
        // ignore if already joined, but still emit socket event
        emit(SOCKET_EVENTS.JOIN_ROOM, { roomId });
        hasJoinedRef.current = true;
      } finally {
        isJoiningRef.current = false;
      }
    };
    doJoin();

    const upsertParticipant = (p) => {
      setParticipantsSafe((prev) => {
        const idx = prev.findIndex((x) => (x.id || x.userId) === (p.id || p.userId));
        if (idx >= 0) {
          const copy = prev.slice();
          copy[idx] = { ...copy[idx], ...p };
          return copy;
        }
        return [...prev, p];
      });
    };

    const removeParticipant = (id) => {
      setParticipantsSafe((prev) => prev.filter((x) => (x.id || x.userId) !== id));
    };

    const handleRoomJoined = (payload) => {
      const room = payload?.room;
      setRoom(room);
      setIsLoading(false);
      
      const serverParticipants = (room?.participants || []).map((p) => ({
        id: p.user?.id || p.id,
        userId: p.user?.id || p.id,
        name: p.user?.username || p.username,
        avatarUrl: p.user?.avatarUrl || p.avatarUrl,
        status: p.status || 'ONLINE'
      }));
      if (serverParticipants.length) {
        setParticipantsSafe((prev) => {
          // preserve local stream for self if present
          const byId = new Map(prev.map((x) => [x.userId || x.id, x]));
          return serverParticipants.map((sp) => ({ ...byId.get(sp.userId) , ...sp }));
        });
      }
    };

    const handleParticipantJoined = (data) => {
      const p = data?.participant;
      if (!p) return;
      upsertParticipant({
        id: p.user?.id || p.id,
        userId: p.user?.id || p.id,
        name: p.user?.username || p.username,
        avatarUrl: p.user?.avatarUrl || p.avatarUrl,
        status: p.status || 'ONLINE'
      });
    };

    const handleParticipantLeft = (data) => {
      const id = data?.userId;
      if (!id) return;
      removeParticipant(id);
    };

    const handleParticipantsAdded = (data) => {
      const added = data?.participants || [];
      if (!added.length) return;
      added.forEach((p) => {
        upsertParticipant({
          id: p.id,
          userId: p.id,
          name: p.username,
          status: p.status || 'ONLINE'
        });
      });
    };
    
    const handleRoomUpdated = (data) => {
      // Use ref to get current roomId to avoid stale closure
      if (data.roomId === currentRoomIdRef.current) {
        setRoom(prevRoom => ({ ...prevRoom, ...data.updates }));
      }
    };

    // Only set up listeners once per room
    if (!listenersSetupRef.current) {
      on(SOCKET_EVENTS.ROOM_JOINED, handleRoomJoined);
      on(SOCKET_EVENTS.PARTICIPANT_JOINED, handleParticipantJoined);
      on(SOCKET_EVENTS.PARTICIPANT_LEFT, handleParticipantLeft);
      on(SOCKET_EVENTS.PARTICIPANTS_ADDED, handleParticipantsAdded);
      on(SOCKET_EVENTS.ROOM_UPDATED, handleRoomUpdated);
      listenersSetupRef.current = true;
    }

    return () => {
      // Only cleanup if we're actually leaving this room
      if (currentRoomIdRef.current === roomId) {
        emit(SOCKET_EVENTS.LEAVE_ROOM, { roomId });
        roomApi.leaveRoom(roomId).catch(() => {});
        off(SOCKET_EVENTS.ROOM_JOINED, handleRoomJoined);
        off(SOCKET_EVENTS.PARTICIPANT_JOINED, handleParticipantJoined);
        off(SOCKET_EVENTS.PARTICIPANT_LEFT, handleParticipantLeft);
        off(SOCKET_EVENTS.PARTICIPANTS_ADDED, handleParticipantsAdded);
        off(SOCKET_EVENTS.ROOM_UPDATED, handleRoomUpdated);
        hasJoinedRef.current = false;
        isJoiningRef.current = false;
        listenersSetupRef.current = false;
        currentRoomIdRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]); // Only depend on roomId - isCallActive, currentCall, callType are checked inside

  // Add current user to participants - merge with existing instead of replacing
  useEffect(() => {
    if (user) {
      setParticipantsSafe((prev) => {
        const existingIndex = prev.findIndex((p) => (p.userId || p.id) === user.id);
        const currentUserParticipant = {
          userId: user.id,
          name: user.username,
          avatarUrl: user.avatarUrl,
          stream: localStream || null,
          isMuted: !audioOn,
          videoOff: !videoOn,
          online: true,
          status: 'ONLINE',
        };

        if (existingIndex >= 0) {
          // Update existing participant
          const updated = [...prev];
          updated[existingIndex] = { ...updated[existingIndex], ...currentUserParticipant };
          return updated;
        } else {
          // Add new participant
          return [...prev, currentUserParticipant];
        }
      });
    }
  }, [localStream, user, audioOn, videoOn]);

  const handleSendMessage = useCallback((content) => {
    if (content?.trim()) {
      sendMessage(content);
    }
  }, [sendMessage]);

  // If in an active call, render call UI immediately (VideoCallRoom manages its own loading)
  if (isCallActive || (currentCall && (callType === CALL_TYPE.VIDEO || callType === CALL_TYPE.VOICE))) {
    return <VideoCallRoom />;
  }

  // Show loading or error state
  if (isLoading) {
    return (
      <AppLayout fullBleed>
        <div className="flex items-center justify-center h-full">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      </AppLayout>
    );
  }

  if (error) {
    return (
      <AppLayout fullBleed>
        <div className="flex flex-col items-center justify-center h-full">
          <div className="text-red-500 text-xl mb-4">{error}</div>
          <button
            onClick={() => window.history.back()}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Back
          </button>
        </div>
      </AppLayout>
    );
  }

  // Normal room UI
  
  return (
    <AppLayout fullBleed>
      <div className="h-full flex flex-col">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-4 py-3 border-b bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/70 z-10">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="font-semibold truncate text-sm sm:text-base">
              {room?.name || `Room: ${roomId.substring(0, 8)}...`}
            </div>
            {room?.type && (
              <span className="hidden sm:inline-flex px-2 py-0.5 text-xs rounded-full bg-blue-100 text-blue-700">
                {room.type.replace(/_/g, ' ')}
              </span>
            )}
            {uniqueParticipants.length > 0 && (
              <span className="hidden sm:inline-flex items-center gap-1 text-xs text-gray-500">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
                </svg>
                {uniqueParticipants.length}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigator.clipboard.writeText(window.location.href)}
              className="px-3 py-1.5 text-xs border rounded hover:bg-gray-50 transition-colors"
              title="Copy invite link"
            >
              <span className="hidden sm:inline">Copy Link</span>
              <svg className="w-4 h-4 sm:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </button>
            <button
              onClick={() => setShowInviteModal(true)}
              className="px-3 py-1.5 text-xs border rounded hover:bg-gray-50 hidden md:inline-flex transition-colors"
              title="Add people"
            >
              Add People
            </button>
            {/* Mobile chat toggle */}
            <button
              onClick={() => setIsChatOpen((v) => !v)}
              className="px-3 py-1.5 text-xs border rounded hover:bg-gray-50 md:hidden transition-colors relative"
              title="Toggle chat"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
          {/* Video Area */}
          <div className="flex-1 p-2 sm:p-4 min-h-0 flex flex-col">
            <div className="flex-1 h-full w-full rounded-xl bg-gray-950/2">
              <VideoGrid participants={uniqueParticipants} className="" />
            </div>
            {/* Controls aligned under video grid on md+ */}
            <div className="hidden md:block pt-3">
              <ControlsBar
                audioOn={audioOn}
                videoOn={videoOn}
                onToggleAudio={toggleAudio}
                onToggleVideo={toggleVideo}
                onHangUp={() => window.history.back()}
                isReconnecting={isReconnecting}
                connectionQuality={connectionQuality}
              />
            </div>
          </div>

          {/* Right sidebar with Room Details, Participants and Chat */}
          <div
            className={
              isChatOpen
                ? 'md:w-96 w-full border-t md:border-t-0 md:border-l bg-white h-[45vh] md:h-auto md:max-h-none flex flex-col min-h-0'
                : 'md:w-96 w-full border-t md:border-t-0 md:border-l bg-white h-[45vh] md:h-auto md:max-h-none hidden md:flex md:flex-col min-h-0'
            }
          >
            {/* Room Details and Participants */}
            <div className="border-b">
              {room && <RoomDetailsPanel room={room} />}
              {uniqueParticipants.length > 0 && <ParticipantsList participants={uniqueParticipants} roomId={roomId} />}
            </div>
            
            {/* Chat Panel */}
            <div className="flex-1 overflow-hidden flex flex-col min-h-0">
              <ChatPanel roomId={roomId} onSendMessage={handleSendMessage} />
            </div>
          </div>
        </div>

        {/* Controls - sticky on mobile only */}
        <div className="md:hidden border-t bg-white p-3 sm:p-4 sticky bottom-0">
          <ControlsBar
            audioOn={audioOn}
            videoOn={videoOn}
            onToggleAudio={toggleAudio}
            onToggleVideo={toggleVideo}
            onHangUp={() => window.history.back()}
            isReconnecting={isReconnecting}
            connectionQuality={connectionQuality}
          />
        </div>
      </div>
      <InviteParticipantsModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        roomId={roomId}
        existingParticipantIds={(uniqueParticipants || []).map(p => p.userId || p.id).filter(Boolean)}
      />
    </AppLayout>
  );
};

export default Room;

