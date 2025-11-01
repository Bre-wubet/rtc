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
  const currentRoomIdRef = useRef(null);
  const listenersSetupRef = useRef(false);
  
  useEffect(() => {
    if (!roomId) return;
    // If a call is already active, let VideoCallRoom manage room joining
    if (isCallActive || currentCall || callType === CALL_TYPE.VIDEO || callType === CALL_TYPE.VOICE) return;
    
    // If already joined this room, don't rejoin
    if (hasJoinedRef.current && currentRoomIdRef.current === roomId) return;
    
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
    
    hasJoinedRef.current = true;
    currentRoomIdRef.current = roomId;
    setIsLoading(true);
    
    const doJoin = async () => {
      try {
        await roomApi.joinRoom(roomId);
      } catch (e) {
        // ignore if already joined
      }
      emit(SOCKET_EVENTS.JOIN_ROOM, { roomId });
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
        listenersSetupRef.current = false;
        currentRoomIdRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, isCallActive, currentCall, callType]);

  // Add current user to participants
  useEffect(() => {
    if (localStream && user) {
      setParticipantsSafe([
        {
          userId: user.id,
          name: user.username,
          avatarUrl: user.avatarUrl,
          stream: localStream,
          isMuted: !audioOn,
          videoOff: !videoOn,
          online: true,
        },
      ]);
    }
  }, [localStream, user, audioOn, videoOn]);

  const handleSendMessage = useCallback((content) => {
    sendMessage(content);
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
        <div className="flex items-center justify-between px-4 py-3 border-b bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/70">
          <div className="font-semibold truncate">Room: {room?.name || roomId}</div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigator.clipboard.writeText(window.location.href)}
              className="px-3 py-1.5 text-xs border rounded hover:bg-gray-50"
              title="Copy invite link"
            >
              Copy Link
            </button>
            <button
              onClick={() => setShowInviteModal(true)}
              className="px-3 py-1.5 text-xs border rounded hover:bg-gray-50 hidden md:inline-flex"
              title="Add people"
            >
              Add People
            </button>
            {/* Mobile chat toggle */}
            <button
              onClick={() => setIsChatOpen((v) => !v)}
              className="px-3 py-1.5 text-xs border rounded hover:bg-gray-50 md:hidden"
              title="Toggle chat"
            >
              {isChatOpen ? 'Hide Chat' : 'Show Chat'}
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

