/**
 * ParticipantsList Component
 * Displays a list of room participants with management options
 */
import { useState } from 'react';
import { FiMoreVertical, FiUserMinus, FiMicOff, FiVideoOff } from 'react-icons/fi';
import Avatar from '../shared/Avatar.jsx';
import useAuthStore from '../../store/useAuthStore.js';
import useSocketStore from '../../store/useSocketStore.js';
import { SOCKET_EVENTS } from '../../utils/constants.js';

const ParticipantsList = ({ participants = [], roomId }) => {
  const [activeMenu, setActiveMenu] = useState(null);
  const { user } = useAuthStore();
  const { emit } = useSocketStore();
  
  // Check if current user is room creator
  const isCreator = participants.find(p => p.isCreator)?.id === user?.id;

  const toggleMenu = (participantId) => {
    setActiveMenu(activeMenu === participantId ? null : participantId);
  };

  const removeParticipant = (participantId) => {
    emit(SOCKET_EVENTS.REMOVE_PARTICIPANT, { roomId, participantId });
    setActiveMenu(null);
  };

  const muteParticipant = (participantId) => {
    emit(SOCKET_EVENTS.MUTE_PARTICIPANT, { roomId, participantId });
    setActiveMenu(null);
  };

  const disableVideo = (participantId) => {
    emit(SOCKET_EVENTS.DISABLE_VIDEO, { roomId, participantId });
    setActiveMenu(null);
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-4">
      <h3 className="text-lg font-medium mb-3">Participants ({Array.isArray(participants) ? participants.length : 0})</h3>
      <ul className="space-y-2">
        {participants.map((participant, index) => {
          const userId = participant?.user?.id || participant.userId || participant.id;
          const uniqueKey = userId ? `user-${userId}` : `participant-${index}`;
          const avatarSrc = participant.avatar || participant.avatarUrl || participant.user?.avatarUrl;
          const displayName = participant.username || participant.name || participant.user?.username || 'User';
          return (
          <li 
            key={uniqueKey} 
            className="flex items-center justify-between py-2 px-3 hover:bg-gray-50 rounded-md"
          >
            <div className="flex items-center">
              <Avatar 
                src={avatarSrc} 
                status={participant.status || 'ONLINE'}
                size="sm"
              />
              <div className="ml-3">
                <div className="font-medium">
                  {displayName}
                  {participant.isCreator && (
                    <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded">
                      Host
                    </span>
                  )}
                  {userId === user.id && (
                    <span className="ml-2 text-xs bg-gray-100 text-gray-800 px-1.5 py-0.5 rounded">
                      You
                    </span>
                  )}
                </div>
                <div className="text-xs text-gray-500">
                  {participant.isMuted && "Muted"}
                  {participant.isVideoOff && (participant.isMuted ? " • " : "") + "Video off"}
                </div>
              </div>
            </div>

            {isCreator && participant.id !== user.id && (
              <div className="relative">
                <button 
                  onClick={() => toggleMenu(participant.id)}
                  className="p-1 rounded-full hover:bg-gray-200"
                >
                  <FiMoreVertical className="h-5 w-5 text-gray-500" />
                </button>
                
                {activeMenu === participant.id && (
                  <div className="absolute right-0 mt-1 w-48 bg-white rounded-md shadow-lg z-10 py-1">
                    <button
                      onClick={() => muteParticipant(participant.id)}
                      className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <FiMicOff className="mr-2 h-4 w-4" />
                      {participant.isMuted ? "Unmute" : "Mute"}
                    </button>
                    <button
                      onClick={() => disableVideo(participant.id)}
                      className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <FiVideoOff className="mr-2 h-4 w-4" />
                      {participant.isVideoOff ? "Enable video" : "Disable video"}
                    </button>
                    <div className="border-t border-gray-100 my-1"></div>
                    <button
                      onClick={() => removeParticipant(participant.id)}
                      className="flex items-center w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                    >
                      <FiUserMinus className="mr-2 h-4 w-4" />
                      Remove
                    </button>
                  </div>
                )}
              </div>
            )}
          </li>
        );})}
      </ul>
    </div>
  );
};

export default ParticipantsList;