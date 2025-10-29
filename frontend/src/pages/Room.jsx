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
import ConnectionQualityIndicator from '../components/call/ConnectionQualityIndicator.jsx';
import DeviceSelector from '../components/call/DeviceSelector.jsx';
import VideoCallRoom from '../components/call/VideoCallRoom.jsx';
import roomApi from '../api/roomApi.js';
import AppLayout from '../components/layout/AppLayout.jsx';
import ParticipantList from '../components/shared/ParticipantList.jsx';
import messageApi from '../api/messageApi.js';

const Room = () => {
  const { roomId } = useParams();
  const { user } = useAuthStore();
  const { localStream, audioOn, videoOn, toggleAudio, toggleVideo, initializeStream } = useMediaStream();
  const { isReconnecting, connectionQuality, callType } = usePeerStore();
  const { currentCall } = useCallStore();
  const { messages, sendMessage } = useChat(roomId);
  const [participants, setParticipants] = useState([]);
  const [participantsError, setParticipantsError] = useState(null);
  const [showDevices, setShowDevices] = useState(false);
  const [typingUsers, setTypingUsers] = useState([]);
  const { emit, on, off } = useSocketStore();

  useEffect(() => {
    initializeStream();
  }, [initializeStream]);

  // Ensure backend join + socket join on mount and load participants
  useEffect(() => {
    if (!roomId) return;
    const doJoin = async () => {
      setParticipantsError(null);
      try {
        await roomApi.joinRoom(roomId);
      } catch (e) {
        /* ignore if already joined */
      }
      emit(SOCKET_EVENTS.JOIN_ROOM, { roomId });
      try {
        const list = await roomApi.getParticipants(roomId);
        setParticipants(list || []);
      } catch (err) {
        setParticipantsError('Failed to load participants');
      }
    };
    doJoin();

    const handleParticipantJoined = async () => {
      try {
        const list = await roomApi.getParticipants(roomId);
        setParticipants(list || []);
      } catch {}
    };
    const handleParticipantLeft = handleParticipantJoined;

    // Typing events (backend emits USER_TYPING / USER_STOPPED_TYPING)
    const handleUserTyping = ({ userObjects }) => {
      setTypingUsers(userObjects?.map(u => u.username) || []);
    };
    const handleUserStoppedTyping = ({ userObjects }) => {
      setTypingUsers(userObjects?.map(u => u.username) || []);
    };

    on(SOCKET_EVENTS.PARTICIPANT_JOINED, handleParticipantJoined);
    on(SOCKET_EVENTS.PARTICIPANT_LEFT, handleParticipantLeft);
    on(SOCKET_EVENTS.USER_TYPING, handleUserTyping);
    on(SOCKET_EVENTS.USER_STOPPED_TYPING, handleUserStoppedTyping);

    return () => {
      emit(SOCKET_EVENTS.LEAVE_ROOM, { roomId });
      roomApi.leaveRoom(roomId).catch(() => {});
      off(SOCKET_EVENTS.PARTICIPANT_JOINED, handleParticipantJoined);
      off(SOCKET_EVENTS.PARTICIPANT_LEFT, handleParticipantLeft);
      off(SOCKET_EVENTS.USER_TYPING, handleUserTyping);
      off(SOCKET_EVENTS.USER_STOPPED_TYPING, handleUserStoppedTyping);
    };
  }, [roomId, emit, on, off]);

  // Add current local preview to grid for better UX
  useEffect(() => {
    if (localStream && user) {
      setParticipants(prev => {
        const userId = user.id;
        // Filter out duplicates of current user and other users
        const uniqueMap = new Map();
        const others = (prev || []).filter(p => {
          const pUserId = p.user?.id || p.userId;
          if (pUserId === userId) return false;
          if (uniqueMap.has(pUserId)) return false;
          uniqueMap.set(pUserId, true);
          return true;
        });
        
        return [
          ...others,
          {
            user: { id: user.id, username: user.username, avatarUrl: user.avatarUrl, status: user.status || 'ONLINE' },
            stream: localStream,
            isMuted: !audioOn,
            videoOff: !videoOn,
          },
        ];
      });
    }
  }, [localStream, user, audioOn, videoOn]);

  const handleSendMessage = (content) => {
    sendMessage(content);
  };

  const handleSendMedia = async (file, caption) => {
    const form = new FormData();
    form.append('file', file);
    form.append('roomId', roomId);
    if (caption) form.append('caption', caption);
    try {
      await messageApi.uploadMedia(form);
    } catch {}
  };

  // Render video call room if in a call
  if (currentCall && (callType === CALL_TYPE.VIDEO || callType === CALL_TYPE.VOICE)) {
    return <VideoCallRoom />;
  }
  
  return (
    <AppLayout fullBleed title={`Room ${roomId}`}>
    <div className="h-[calc(100vh-56px)] flex flex-col">
      {/* Room Header */}
      <div className="relative flex items-center justify-between px-4 py-3 border-b bg-white">
        <div className="min-w-0">
          <div className="text-sm text-gray-500">Room</div>
          <div className="font-semibold truncate">{roomId}</div>
          <div className="mt-1 text-xs text-gray-500">
            {Array.isArray(participants) ? participants.length : 0} participant{(participants?.length || 0) === 1 ? '' : 's'}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ConnectionQualityIndicator quality={connectionQuality} isReconnecting={isReconnecting} />
          <VoiceCallButton roomId={roomId} />
          <VideoCallButton roomId={roomId} />
          <button
            onClick={() => setShowDevices(v => !v)}
            className="px-3 py-1.5 text-xs border rounded hover:bg-gray-50"
            title="Device settings"
          >
            Devices
          </button>
          <button
            onClick={() => navigator.clipboard.writeText(window.location.href)}
            className="px-3 py-1.5 text-xs border rounded hover:bg-gray-50"
            title="Copy invite link"
          >
            Copy Link
          </button>
        </div>

        {showDevices && (
          <div className="absolute right-4 top-full mt-2 z-20">
            <DeviceSelector
              onDeviceChange={() => {/* handled inside store consumers */}}
              onClose={() => setShowDevices(false)}
            />
          </div>
        )}
      </div>
      {/* Main Content */}
      <div className="flex-1 flex">
        {/* Video Grid */}
        <div className="flex-1 p-4">
          {participantsError ? (
            <div className="text-sm text-red-600 mb-2 flex items-center justify-between">
              <span>{participantsError}</span>
              <button
                className="text-xs px-2 py-1 border rounded hover:bg-gray-50"
                onClick={async () => {
                  setParticipantsError(null);
                  try {
                    const list = await roomApi.getParticipants(roomId);
                    setParticipants(list || []);
                  } catch (e) {
                    setParticipantsError('Failed to load participants');
                  }
                }}
              >Retry</button>
            </div>
          ) : null}
          <VideoGrid participants={participants} />
        </div>

        {/* Right Sidebar */}
        <div className="w-[380px] border-l bg-white flex flex-col">
          {/* Participants */}
          <div className="p-4 border-b">
            <ParticipantList participants={participants} roomId={roomId} />
          </div>
          {/* Chat */}
          <div className="flex-1">
            <ChatPanel roomId={roomId} onSendMessage={handleSendMessage} onSendMedia={handleSendMedia} typingUsers={typingUsers} />
          </div>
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

