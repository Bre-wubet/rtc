/**
 * RoomCard Component (Table Row Format)
 * Table row component for displaying room information with actions
 */
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Avatar from '../shared/Avatar.jsx';
import Button from '../shared/Button.jsx';
import { ROOM_TYPE } from '../../utils/constants.js';
import { clsx } from 'clsx';
import {
  FiUsers,
  FiLock,
  FiUnlock,
  FiVideo,
  FiMessageCircle,
  FiMoreVertical,
  FiTrash2,
  FiClock,
  FiUser,
} from 'react-icons/fi';

const RoomCard = ({
  room,
  currentUserId,
  onJoin,
  onDelete,
  isSelectionMode = false,
  isSelected = false,
  onToggleSelection,
}) => {
  const navigate = useNavigate();

  // Calculate active participants (those who haven't left)
  const activeParticipants = useMemo(() => {
    if (!room?.participants || !Array.isArray(room.participants)) return [];
    return room.participants.filter((p) => !p.leftAt);
  }, [room?.participants]);

  // Get participant count
  const participantCount = activeParticipants.length;

  // Check if current user is the creator/host
  const isCreator = useMemo(() => {
    if (!currentUserId || !room?.participants || !Array.isArray(room.participants)) return false;
    
    // Check among active participants if current user has HOST role
    const creator = activeParticipants.find((p) => {
      const participantUserId = p.userId || p.user?.id || p.id;
      const isCurrentUser = participantUserId === currentUserId;
      const isHostRole = p.role === 'HOST';
      return isCurrentUser && isHostRole;
    });
    
    return !!creator;
  }, [currentUserId, activeParticipants]);

  // Get other participants (excluding current user)
  const otherParticipants = useMemo(() => {
    if (!activeParticipants || !currentUserId) return activeParticipants || [];
    return activeParticipants.filter(
      (p) => (p.userId || p.user?.id || p.id) !== currentUserId
    );
  }, [activeParticipants, currentUserId]);

  // Get room type label and icon
  const roomTypeInfo = useMemo(() => {
    const type = room?.type || ROOM_TYPE.ONE_TO_ONE;
    const labels = {
      [ROOM_TYPE.ONE_TO_ONE]: '1:1 Chat',
      [ROOM_TYPE.ONE_TO_MANY]: 'Broadcast',
      [ROOM_TYPE.MANY_TO_ONE]: 'Many to One',
      [ROOM_TYPE.MANY_TO_MANY]: 'Group',
    };
    return {
      label: labels[type] || 'Room',
      icon: type === ROOM_TYPE.ONE_TO_ONE ? <FiUser className="w-4 h-4" /> : <FiUsers className="w-4 h-4" />,
    };
  }, [room?.type]);

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  // Get room display name
  const roomDisplayName = useMemo(() => {
    if (room?.name && room.name.trim()) return room.name;
    
    // For ONE_TO_ONE rooms, show the other participant's name
    if (room?.type === ROOM_TYPE.ONE_TO_ONE) {
      // Try to find other participant
      if (otherParticipants.length > 0) {
        const other = otherParticipants[0];
        const otherName = other.user?.username || other.username || other.name;
        if (otherName) {
          return otherName;
        }
      }
      
      // If otherParticipants is empty but we have participants, try to find the other one
      if (activeParticipants.length >= 2) {
        const other = activeParticipants.find(
          (p) => (p.userId || p.user?.id || p.id) !== currentUserId
        );
        if (other) {
          const otherName = other.user?.username || other.username || other.name;
          if (otherName) {
            return otherName;
          }
        }
      }
      
      return 'Private Chat';
    }
    
    // For group rooms without a name
    if (activeParticipants.length > 0) {
      const participantNames = activeParticipants
        .slice(0, 3)
        .map((p) => p.user?.username || p.username || p.name)
        .filter(Boolean)
        .join(', ');
      if (participantNames) {
        return participantNames + (activeParticipants.length > 3 ? '...' : '');
      }
    }
    
    return 'Unnamed Room';
  }, [room?.name, room?.type, otherParticipants, activeParticipants, currentUserId]);

  // Handle join - navigates to chat room
  const handleJoin = () => {
    if (onJoin) {
      onJoin(room.id);
    } else {
      navigate(`/chat/${room.id}`);
    }
  };

  // Handle delete
  const handleDelete = (e) => {
    e.stopPropagation(); // Prevent card click
    if (onDelete) {
      onDelete(room.id);
    }
  };

  const handleCardClick = () => {
    if (isSelectionMode && onToggleSelection && isCreator) {
      // Only allow selection if user is creator/host
      onToggleSelection(room.id);
    } else if (!isSelectionMode && onJoin) {
      handleJoin();
    }
  };

  const handleCheckboxChange = (e) => {
    e.stopPropagation();
    if (onToggleSelection && isCreator) {
      onToggleSelection(room.id);
    }
  };

  return (
    <tr
      className={clsx(
        'bg-white border-b border-gray-200 hover:bg-gray-50 transition-colors',
        isSelectionMode && isCreator && 'cursor-pointer',
        isSelected && 'bg-blue-50'
      )}
      onClick={handleCardClick}
    >
      {/* Selection Checkbox */}
      {isSelectionMode && (
        <td className="px-4 py-4 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
          {isCreator ? (
            <label className="flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={isSelected}
                onChange={handleCheckboxChange}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
            </label>
          ) : (
            <div
              className="w-4 h-4 border-2 border-gray-300 rounded bg-gray-100 cursor-not-allowed"
              title="Only room hosts can delete rooms"
            />
          )}
        </td>
      )}

      {/* Room Avatar/Participants */}
      <td className="px-4 py-4 whitespace-nowrap">
        <div className="flex items-center">
          {room?.type === ROOM_TYPE.ONE_TO_ONE && otherParticipants.length > 0 ? (
            <Avatar
              src={otherParticipants[0]?.user?.avatarUrl || otherParticipants[0]?.avatarUrl}
              name={otherParticipants[0]?.user?.username || otherParticipants[0]?.username}
              size="md"
              status={otherParticipants[0]?.status}
            />
          ) : (
            <div className="flex -space-x-2">
              {otherParticipants.slice(0, 3).map((participant, idx) => {
                const userId = participant.userId || participant.user?.id || participant.id;
                return (
                  <Avatar
                    key={userId || idx}
                    src={participant.user?.avatarUrl || participant.avatarUrl}
                    name={participant.user?.username || participant.username}
                    size="sm"
                    status={participant.status}
                    className="border-2 border-white"
                  />
                );
              })}
              {otherParticipants.length > 3 && (
                <div className="w-8 h-8 rounded-full bg-gray-300 border-2 border-white flex items-center justify-center text-xs font-medium text-gray-700">
                  +{otherParticipants.length - 3}
                </div>
              )}
              {otherParticipants.length === 0 && (
                <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                  <FiUsers className="w-4 h-4 text-gray-500" />
                </div>
              )}
            </div>
          )}
        </div>
      </td>

      {/* Room Name */}
      <td className="px-4 py-4">
        <div className="flex flex-col">
          <h3 className="text-sm font-semibold text-gray-900 truncate max-w-xs" title={roomDisplayName}>
            {roomDisplayName}
          </h3>
          {room?.description && (
            <p className="text-xs text-gray-500 truncate max-w-xs mt-1" title={room.description}>
              {room.description}
            </p>
          )}
        </div>
      </td>

      {/* Room Type */}
      <td className="px-4 py-4 whitespace-nowrap">
        <div className="flex items-center gap-2">
          {roomTypeInfo.icon}
          <span className="text-sm text-gray-700">{roomTypeInfo.label}</span>
        </div>
      </td>

      {/* Privacy Status */}
      <td className="px-4 py-4 whitespace-nowrap">
        <div className="flex items-center gap-2">
          {room?.isPrivate ? (
            <>
              <FiLock className="w-4 h-4 text-gray-500" />
              <span className="text-sm text-gray-700">Private</span>
            </>
          ) : (
            <>
              <FiUnlock className="w-4 h-4 text-gray-500" />
              <span className="text-sm text-gray-700">Public</span>
            </>
          )}
        </div>
      </td>

      {/* Participants Count */}
      <td className="px-4 py-4 whitespace-nowrap">
        <div className="flex items-center gap-2">
          <FiUsers className="w-4 h-4 text-gray-500" />
          <span className="text-sm text-gray-700">
            {participantCount}
          </span>
        </div>
      </td>

      {/* Last Updated */}
      <td className="px-4 py-4 whitespace-nowrap">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <FiClock className="w-4 h-4" />
          <span>{room?.updatedAt ? formatDate(room.updatedAt) : '-'}</span>
        </div>
      </td>

      {/* Host Badge */}
      <td className="px-4 py-4 whitespace-nowrap">
        {isCreator ? (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            Host
          </span>
        ) : (
          <span className="text-sm text-gray-400">-</span>
        )}
      </td>

      {/* Actions */}
      <td className="px-4 py-4 whitespace-nowrap text-right text-sm font-medium">
        {!isSelectionMode ? (
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                handleJoin();
              }}
              className="flex items-center justify-center gap-1"
            >
              <FiMessageCircle className="w-4 h-4" />
              <span className="hidden sm:inline">Join</span>
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/call/video/${room.id}`);
              }}
              className="flex items-center justify-center"
              title="Start Video Call"
            >
              <FiVideo className="w-4 h-4" />
            </Button>

            {isCreator && (
              <button
                onClick={handleDelete}
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title="Delete Room"
              >
                <FiTrash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ) : (
          <div className="text-center">
            {isCreator ? (
              <span className={clsx('text-sm font-medium', isSelected ? 'text-blue-600' : 'text-gray-500')}>
                {isSelected ? 'Selected' : 'Select'}
              </span>
            ) : (
              <span className="text-sm text-gray-400">-</span>
            )}
          </div>
        )}
      </td>
    </tr>
  );
};

export default RoomCard;

