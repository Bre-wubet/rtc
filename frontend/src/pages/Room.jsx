/**
 * Room Page
 * Main WebRTC room interface
 */
import { useEffect, useMemo, useRef, useState } from 'react';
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

const Room = () => {
  const { roomId } = useParams();
  const { user } = useAuthStore();
  const { localStream, audioOn, videoOn, toggleAudio, toggleVideo, initializeStream } = useMediaStream();
  const { isReconnecting, connectionQuality, callType } = usePeerStore();
  const { currentCall } = useCallStore();
  const { messages, sendMessage } = useChat(roomId);
  const [participants, setParticipants] = useState([]);
  const participantsRef = useRef([]);
  const setParticipantsSafe = (updater) => {
    setParticipants((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      participantsRef.current = next;
      return next;
    });
  };
  const { emit, on, off } = useSocketStore();

  useEffect(() => {
    initializeStream();
  }, [initializeStream]);

  // Ensure backend join + socket join on mount; hydrate participants from server payloads
  useEffect(() => {
    if (!roomId) return;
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
      const serverParticipants = (room?.participants || []).map((p) => ({
        id: p.user?.id || p.id,
        userId: p.user?.id || p.id,
        name: p.user?.username || p.username,
        avatarUrl: p.user?.avatarUrl || p.avatarUrl,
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
      });
    };

    const handleParticipantLeft = (data) => {
      const id = data?.userId;
      if (!id) return;
      removeParticipant(id);
    };

    on(SOCKET_EVENTS.ROOM_JOINED, handleRoomJoined);
    on(SOCKET_EVENTS.PARTICIPANT_JOINED, handleParticipantJoined);
    on(SOCKET_EVENTS.PARTICIPANT_LEFT, handleParticipantLeft);

    return () => {
      emit(SOCKET_EVENTS.LEAVE_ROOM, { roomId });
      roomApi.leaveRoom(roomId).catch(() => {});
      off(SOCKET_EVENTS.ROOM_JOINED, handleRoomJoined);
      off(SOCKET_EVENTS.PARTICIPANT_JOINED, handleParticipantJoined);
      off(SOCKET_EVENTS.PARTICIPANT_LEFT, handleParticipantLeft);
    };
  }, [roomId, emit, on, off]);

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

  const handleSendMessage = (content) => {
    sendMessage(content);
  };

  // Render video call room if in a call
  if (currentCall && (callType === CALL_TYPE.VIDEO || callType === CALL_TYPE.VOICE)) {
    return <VideoCallRoom />;
  }
  
  return (
    <AppLayout>
    <div className="min-h-screen flex flex-col">
      {/* Room Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b bg-white">
        <div className="font-semibold">Room: {roomId}</div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigator.clipboard.writeText(window.location.href)}
            className="px-3 py-1.5 text-xs border rounded hover:bg-gray-50"
            title="Copy invite link"
          >
            Copy Link
          </button>
        </div>
      </div>
      {/* Main Content */}
      <div className="flex-1 flex">
        {/* Video Grid */}
        <div className="flex-1 p-4">
          <VideoGrid participants={participants} />
        </div>

        {/* Chat Sidebar */}
        <div className="w-80 border-l bg-white">
          <ChatPanel roomId={roomId} onSendMessage={handleSendMessage} />
        </div>
      </div>

      {/* Controls */}
      <div className="border-t bg-white p-4">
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
  </AppLayout>
  );
};

export default Room;

