/**
 * CreateRoom Page
 * Create a new room
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/shared/Button.jsx';
import AppLayout from '../components/layout/AppLayout.jsx';
import roomApi from '../api/roomApi.js';
import { ROOM_TYPE } from '../utils/constants.js';

const CreateRoom = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    type: ROOM_TYPE.MANY_TO_MANY,
    isPrivate: false,
    maxParticipants: 10,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      // Validate form data
      if (!formData.name.trim()) {
        setError('Room name is required');
        setIsLoading(false);
        return;
      }

      // Ensure maxParticipants is a valid number
      const maxParticipants = parseInt(formData.maxParticipants, 10);
      if (isNaN(maxParticipants) || maxParticipants < 2) {
        formData.maxParticipants = 10; // Default to 10 if invalid
      }
      
      const room = await roomApi.createRoom(formData);
      navigate(`/room/${room.id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create room');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AppLayout hideSidebar title="Create Room">
      <div className="max-w-md mx-auto w-full bg-white rounded-lg shadow-lg p-8 mt-10">
        <h1 className="text-3xl font-bold text-center mb-8">Create Room</h1>

        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="room-name" className="block text-sm font-medium text-gray-700 mb-2">
              Room Name
            </label>
            <input
              id="room-name"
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
            <label htmlFor="room-description" className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              id="room-description"
              name="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Enter room description (optional)"
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows="3"
            />
          </div>

          <div>
            <label htmlFor="room-type" className="block text-sm font-medium text-gray-700 mb-2">
              Room Type
            </label>
            <select
              id="room-type"
              name="type"
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value={ROOM_TYPE.ONE_TO_ONE}>One-to-One</option>
              <option value={ROOM_TYPE.ONE_TO_MANY}>One-to-Many (Broadcast)</option>
              <option value={ROOM_TYPE.MANY_TO_ONE}>Many-to-One</option>
              <option value={ROOM_TYPE.MANY_TO_MANY}>Many-to-Many (Conference)</option>
            </select>
          </div>

          <div>
            <label htmlFor="room-max-participants" className="block text-sm font-medium text-gray-700 mb-2">
              Max Participants
            </label>
            <input
              id="room-max-participants"
              name="maxParticipants"
              type="number"
              min="2"
              max="50"
              value={formData.maxParticipants}
              onChange={(e) => setFormData({ ...formData, maxParticipants: parseInt(e.target.value, 10) })}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-gray-500 mt-1">Maximum number of people who can join this room</p>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="room-is-private"
              name="isPrivate"
              checked={formData.isPrivate}
              onChange={(e) => setFormData({ ...formData, isPrivate: e.target.checked })}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <label htmlFor="room-is-private" className="ml-2 text-sm text-gray-700">
              Private Room
            </label>
          </div>

          <div className="flex space-x-4">
            <Button
              type="submit"
              className="flex-1"
              isLoading={isLoading}
            >
              Create Room
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate('/dashboard')}
              disabled={isLoading}
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
};

export default CreateRoom;

