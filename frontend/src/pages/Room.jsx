/**
 * Room Page
 * Main WebRTC room interface
 */
import { useEffect, useState } from 'react';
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
import VoiceCallButton from '../components/call/VoiceCallButton.jsx';
import VideoCallButton from '../components/call/VideoCallButton.jsx';
import VideoCallRoom from '../components/call/VideoCallRoom.jsx';
import roomApi from '../api/roomApi.js';
import AppLayout from '../components/layout/AppLayout.jsx';

const Room = () => {
  const { roomId } = useParams();
  const { user } = useAuthStore();
  const { localStream, audioOn, videoOn, toggleAudio, toggleVideo, initializeStream } = useMediaStream();
  const { isReconnecting, connectionQuality, callType } = usePeerStore();
  const { currentCall } = useCallStore();
  const { messages, sendMesdsage } = useChat(roomId);
  const [participants, setParticipants] = useState([]);
  const { emit, on, off } = useSocketStore();

  useEffect(() => {
    initializeStream();
  }, [initializeStream]);

  // Ensure backend join + socket join on mount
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

    const handleParticipantJoined = (data) => {
      // Placeholder to extend with remote streams via SFU
      // We can load participants list here if sent from server
    };
    on(SOCKET_EVENTS.PARTICIPANT_JOINED, handleParticipantJoined);

    return () => {
      emit(SOCKET_EVENTS.LEAVE_ROOM, { roomId });
      roomApi.leaveRoom(roomId).catch(() => {});
      off(SOCKET_EVENTS.PARTICIPANT_JOINED, handleParticipantJoined);
    };
  }, [roomId, emit, on, off]);

  // Add current user to participants
  useEffect(() => {
    if (localStream && user) {
      setParticipants([
        {
          userId: user.id,
          name: user.username,
          avatarUrl: user.avatarUrl,
          stream: localStream,
          isMuted: !audioOn,
          videoOff: !videoOn,
          status: user.status || 'ONLINE',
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
    <AppLayout fullBleed title={`Room ${roomId}`}>
    <div className="h-[calc(100vh-56px)] flex flex-col">
      {/* Room Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b bg-white">
        <div className="font-semibold">Room: {roomId}</div>
        <div className="flex items-center gap-2">
          <VoiceCallButton />
          <VideoCallButton />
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

