/**
 * RoomCard Component
 * Displays a room card with information and actions
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiUsers, FiInfo, FiLock, FiUnlock, FiMoreVertical, FiTrash2, FiEdit } from 'react-icons/fi';
import useAuthStore from '../../store/useAuthStore.js';
import roomApi from '../../api/roomApi.js';

const RoomCard = ({ room, currentUserId, onJoin, onDelete }) => {
  const [showMenu, setShowMenu] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const navigate = useNavigate();
  
  // Check if current user is room creator/host (fallback to createdBy)
  const isCreator = (room.participants || []).some(p => (p.user?.id || p.id) === currentUserId && p.role === 'HOST')
    || room?.createdBy === currentUserId;

  const handleJoinRoom = () => {
    if (onJoin) {
      onJoin(room.id);
    } else {
      navigate(`/room/${room.id}`);
    }
  };

  const handleDeleteRoom = async () => {
    if (!isCreator) return;
    setIsDeleting(true);
    try {
      // If parent provided a handler, delegate deletion (confirmation handled by parent)
      if (onDelete) {
        await onDelete(room.id);
      } else {
        // Local confirmation only when no parent handler is provided
        const ok = window.confirm('Are you sure you want to delete this room?');
        if (!ok) return;
        await roomApi.deleteRoom(room.id);
      }
    } catch (error) {
      const msg = error?.response?.data?.message || error?.message || 'Failed to delete room';
      console.error('Error deleting room:', msg);
      alert(msg);
    } finally {
      setIsDeleting(false);
      setShowMenu(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
      <div className="p-4">
        <div className="flex justify-between items-start">
          <h3 className="text-lg font-semibold truncate">{room.name}</h3>
          {isCreator && (
            <div className="relative">
              <button 
                onClick={() => setShowMenu(!showMenu)}
                className="p-1 rounded-full hover:bg-gray-100"
                disabled={isDeleting}
              >
                <FiMoreVertical className="h-5 w-5 text-gray-500" />
              </button>
              
              {showMenu && (
                <div className="absolute right-0 mt-1 w-48 bg-white rounded-md shadow-lg z-10 py-1">
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      navigate(`/room/${room.id}`);
                    }}
                    className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  >
                    <FiEdit className="mr-2 h-4 w-4" />
                    Manage Room
                  </button>
                  <button
                    onClick={handleDeleteRoom}
                    className="flex items-center w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                    disabled={isDeleting}
                  >
                    <FiTrash2 className="mr-2 h-4 w-4" />
                    {isDeleting ? 'Deleting...' : 'Delete Room'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
        
        {room.description && (
          <div className="mt-2 text-sm text-gray-600 line-clamp-2">
            <div className="flex items-start">
              <FiInfo className="h-4 w-4 mt-0.5 mr-1 flex-shrink-0" />
              <p>{room.description}</p>
            </div>
          </div>
        )}

        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center text-sm text-gray-500">
            <FiUsers className="h-4 w-4 mr-1" />
            <span>
              {Array.isArray(room.participants) ? room.participants.filter(p => !p.leftAt).length : 0} / {room.maxParticipants || '∞'}
            </span>
          </div>
          
          <div className="flex items-center text-sm text-gray-500">
            {room.isPrivate ? (
              <FiLock className="h-4 w-4 mr-1" />
            ) : (
              <FiUnlock className="h-4 w-4 mr-1" />
            )}
            <span>{room.isPrivate ? 'Private' : 'Public'}</span>
          </div>
        </div>
      </div>
      
      <button
        onClick={handleJoinRoom}
        className="w-full py-2 bg-blue-500 hover:bg-blue-600 text-white font-medium transition-colors duration-300"
        disabled={isDeleting}
      >
        Join Room
      </button>
    </div>
  );
};

export default RoomCard;