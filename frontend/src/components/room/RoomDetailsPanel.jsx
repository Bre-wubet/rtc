/**
 * RoomDetailsPanel Component
 * Displays room information and provides access to room settings
 */
import { useState } from 'react';
import { FiSettings, FiUsers, FiCopy, FiInfo } from 'react-icons/fi';
import Button from '../shared/Button.jsx';
import RoomSettingsModal from './RoomSettingsModal.jsx';
import useAuthStore from '../../store/useAuthStore.js';

const RoomDetailsPanel = ({ room = {}, participants = [] }) => {
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const { user } = useAuthStore();
  
  // Check if current user is room host (HOST role)
  const currentParticipant = participants?.find(p => (p.userId || p.user?.id || p.id) === user?.id);
  const isHost = currentParticipant?.role === 'HOST' || room?.participants?.find(p => (p.userId || p.user?.id || p.id) === user?.id)?.role === 'HOST';

  const handleCopyRoomId = () => {
    if (!room?.id) return;
    navigator.clipboard.writeText(room.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-4 mb-4">
      <div className="flex justify-between items-start mb-2">
        <h2 className="text-xl font-semibold">{room?.name || 'Room'}</h2>
        {isHost && (
          <Button 
            variant="icon" 
            onClick={() => setIsSettingsModalOpen(true)}
            title="Room Settings"
          >
            <FiSettings className="h-5 w-5" />
          </Button>
        )}
      </div>

      {room?.description && (
        <div className="mb-3 text-gray-600">
          <div className="flex items-start">
            <FiInfo className="h-4 w-4 mt-1 mr-2" />
            <p>{room.description}</p>
          </div>
        </div>
      )}

      <div className="flex items-center text-sm text-gray-500 mb-3">
        <FiUsers className="h-4 w-4 mr-2" />
        <span>
          {Array.isArray(participants) ? participants.length : 0} / {room?.maxParticipants || '∞'} participants
        </span>
      </div>

      <div className="flex items-center">
        <div className="flex-1 flex items-center">
          <div className="text-xs bg-gray-100 rounded px-2 py-1 flex-1 truncate mr-2">
            Room ID: {room?.id || '—'}
          </div>
          <Button
            variant="icon"
            onClick={handleCopyRoomId}
            title={copied ? "Copied!" : "Copy Room ID"}
            className={copied ? "text-green-500" : ""}
          >
            <FiCopy className="h-4 w-4" />
          </Button>
        </div>
        <div className="text-xs bg-gray-100 rounded px-2 py-1">
          {room?.isPrivate ? "Private" : "Public"}
        </div>
      </div>

      {isSettingsModalOpen && (
        <RoomSettingsModal
          isOpen={isSettingsModalOpen}
          onClose={() => setIsSettingsModalOpen(false)}
          room={room}
        />
      )}
    </div>
  );
};

export default RoomDetailsPanel;