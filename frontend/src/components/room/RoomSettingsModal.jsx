/**
 * RoomSettingsModal Component
 * Modal for editing room settings
 */
import { useState, useEffect } from 'react';
import Modal from '../shared/Modal.jsx';
import Button from '../shared/Button.jsx';
import { ROOM_TYPE } from '../../utils/constants.js';
import useSocketStore from '../../store/useSocketStore.js';
import { SOCKET_EVENTS } from '../../utils/constants.js';

const RoomSettingsModal = ({ isOpen, onClose, room }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    isPrivate: false,
    maxParticipants: 10,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const { emit, on, off } = useSocketStore();

  // Initialize form data when room data changes
  useEffect(() => {
    if (room) {
      setFormData({
        name: room.name || '',
        description: room.description || '',
        isPrivate: room.isPrivate || false,
        maxParticipants: room.maxParticipants || 10,
      });
    }
  }, [room]);

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setError(null);
      setIsLoading(false);
    }
  }, [isOpen]);

  // Listen for room update success
  useEffect(() => {
    const handleRoomUpdated = (data) => {
      if (data?.roomId === room?.id) {
        setIsLoading(false);
        onClose();
      }
    };

    on(SOCKET_EVENTS.ROOM_UPDATED, handleRoomUpdated);
    return () => off(SOCKET_EVENTS.ROOM_UPDATED, handleRoomUpdated);
  }, [on, off, room?.id, onClose]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    emit(SOCKET_EVENTS.UPDATE_ROOM, {
      roomId: room.id,
      ...formData
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Room Settings" size="md">
      <div className="p-4">
        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="settings-room-name" className="block text-sm font-medium text-gray-700 mb-2">
              Room Name
            </label>
            <input
              id="settings-room-name"
              name="name"
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Enter room name"
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoComplete="off"
              required
            />
          </div>
          
          <div>
            <label htmlFor="settings-room-description" className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              id="settings-room-description"
              name="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Enter room description (optional)"
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows="3"
            />
          </div>

          <div>
            <label htmlFor="settings-room-max-participants" className="block text-sm font-medium text-gray-700 mb-2">
              Max Participants
            </label>
            <input
              id="settings-room-max-participants"
              name="maxParticipants"
              type="number"
              min="2"
              max="50"
              value={formData.maxParticipants}
              onChange={(e) => setFormData({ ...formData, maxParticipants: parseInt(e.target.value, 10) })}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="settings-room-is-private"
              name="isPrivate"
              checked={formData.isPrivate}
              onChange={(e) => setFormData({ ...formData, isPrivate: e.target.checked })}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <label htmlFor="settings-room-is-private" className="ml-2 text-sm text-gray-700">
              Private Room
            </label>
          </div>

          <div className="flex space-x-4 pt-4">
            <Button
              type="submit"
              className="flex-1"
              isLoading={isLoading}
            >
              Save Changes
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
};

export default RoomSettingsModal;