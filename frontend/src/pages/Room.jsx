/**
 * Room Page
 * Main WebRTC room interface
 */
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore.js';
import { useMediaStream } from '../hooks/useMediaStream.js';
import { useChat } from '../hooks/useChat.js';
import VideoGrid from '../components/video/VideoGrid.jsx';
import ControlsBar from '../components/video/ControlsBar.jsx';
import ChatPanel from '../components/chat/ChatPanel.jsx';

const Room = () => {
  const { roomId } = useParams();
  const { user } = useAuthStore();
  const { localStream, audioOn, videoOn, toggleAudio, toggleVideo, initializeStream } = useMediaStream();
  const { messages, sendMessage } = useChat(roomId);
  const [participants, setParticipants] = useState([]);

  useEffect(() => {
    initializeStream();
  }, [initializeStream]);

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
          online: true,
        },
      ]);
    }
  }, [localStream, user, audioOn, videoOn]);

  const handleSendMessage = (content) => {
    sendMessage(content);
  };

  return (
    <div className="h-screen flex flex-col">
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
        />
      </div>
    </div>
  );
};

export default Room;

