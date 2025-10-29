/**
 * ParticipantList Component
 * Shows list of participants in a room with their presence status
 */
import { useEffect, useState } from 'react';
import Avatar from './Avatar';
import usePresenceStore, { PRESENCE_STATUS } from '../../store/usePresenceStore';
import useAuthStore from '../../store/useAuthStore';
import { formatTime } from '../../utils/formatTime';

const ParticipantList = ({ participants = [], roomId }) => {
  const { getUserStatus, getLastSeen, getUserStatusMessage } = usePresenceStore();
  const { user: currentUser } = useAuthStore();

  const getStatusLabel = (status) => {
    switch (status) {
      case PRESENCE_STATUS.ONLINE:
        return 'Online';
      case PRESENCE_STATUS.AWAY:
        return 'Away';
      case PRESENCE_STATUS.BUSY:
        return 'Busy';
      case PRESENCE_STATUS.IN_CALL:
        return 'In Call';
      case PRESENCE_STATUS.IDLE:
        return 'Idle';
      case PRESENCE_STATUS.OFFLINE:
        return 'Offline';
      default:
        return 'Unknown';
    }
  };

  const formatLastSeen = (timestamp) => {
    if (!timestamp) return '';
    
    const now = new Date();
    const lastSeen = new Date(timestamp);
    const diffMs = now - lastSeen;
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-4 border-b">
        <h3 className="font-semibold text-gray-900">
          Participants ({participants.length})
        </h3>
      </div>
      
      <div className="divide-y max-h-96 overflow-y-auto">
        {participants.map((participant, idx) => {
          const user = participant.user || participant;
          const userId = user.id;
          // Create unique key combining user ID and index to prevent duplicates
          const uniqueKey = userId ? `user-${userId}` : `participant-${idx}`;
          const status = getUserStatus(userId);
          const statusMessage = getUserStatusMessage(userId);
          const lastSeen = getLastSeen(userId);
          const isCurrentUser = userId === currentUser?.id;
          
          return (
            <div
              key={uniqueKey}
              className="p-3 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-start gap-3">
                {/* Avatar with status */}
                <div className="relative flex-shrink-0">
                  <Avatar
                    src={user.avatarUrl}
                    name={user.username || user.name}
                    size="md"
                    status={status}
                  />
                  
                  {/* Audio/Video indicators */}
                  <div className="absolute -bottom-1 -right-1 flex gap-0.5">
                    {participant.isMuted && (
                      <div className="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center">
                        <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path
                            fillRule="evenodd"
                            d="M13.477 14.89A6 6 0 015.11 6.524l8.367 8.368zm1.414-1.414L6.524 5.11a6 6 0 018.367 8.367zM18 10a8 8 0 11-16 0 8 8 0 0116 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </div>
                    )}
                    {participant.videoOff && (
                      <div className="w-5 h-5 bg-gray-500 rounded-full flex items-center justify-center">
                        <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" />
                        </svg>
                      </div>
                    )}
                  </div>
                </div>

                {/* User info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-gray-900 truncate">
                      {user.username || user.name}
                      {isCurrentUser && (
                        <span className="ml-1 text-xs text-gray-500">(You)</span>
                      )}
                    </p>
                  </div>
                  
                  {/* Status */}
                  <p className="text-xs text-gray-500">
                    {getStatusLabel(status)}
                    {status === PRESENCE_STATUS.OFFLINE && lastSeen && (
                      <span className="ml-1">• {formatLastSeen(lastSeen)}</span>
                    )}
                  </p>
                  
                  {/* Custom status message */}
                  {statusMessage && (
                    <p className="text-xs text-gray-600 italic mt-1 truncate">
                      &ldquo;{statusMessage}&rdquo;
                    </p>
                  )}
                  
                  {/* Role/Permission badges */}
                  {participant.role && (
                    <div className="mt-1">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                        {participant.role}
                      </span>
                    </div>
                  )}
                </div>

                {/* Actions menu */}
                <div className="flex-shrink-0">
                  {!isCurrentUser && (
                    <button
                      className="p-1 hover:bg-gray-100 rounded transition-colors"
                      aria-label="More options"
                    >
                      <svg className="w-5 h-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        
        {participants.length === 0 && (
          <div className="p-8 text-center text-gray-500">
            <p>No participants yet</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ParticipantList;

