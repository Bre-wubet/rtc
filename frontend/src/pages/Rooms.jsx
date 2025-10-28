/**
 * Rooms Page
 * Lists rooms user can join
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout.jsx';
import Button from '../components/shared/Button.jsx';
import roomApi from '../api/roomApi.js';

const Rooms = () => {
  const navigate = useNavigate();
  const [rooms, setRooms] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [joinRoomId, setJoinRoomId] = useState('');

  const loadRooms = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await roomApi.getMyRooms();
      setRooms(Array.isArray(list) ? list : []);
    } catch (e) {
      setError('Failed to load rooms');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRooms();
  }, []);

  const handleJoin = async (roomId) => {
    try {
      await roomApi.joinRoom(roomId);
      navigate(`/room/${roomId}`);
    } catch (e) {
      // noop
    }
  };

  const handleJoinById = async () => {
    if (!joinRoomId.trim()) return;
    setError(null);
    try {
      await roomApi.joinRoom(joinRoomId.trim());
      navigate(`/room/${joinRoomId.trim()}`);
    } catch (e) {
      setError('Failed to join room. Check the Room ID or permissions.');
    }
  };

  return (
    <AppLayout title="Rooms">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
        <h2 className="text-xl font-semibold">Available Rooms</h2>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={joinRoomId}
            onChange={(e) => setJoinRoomId(e.target.value)}
            placeholder="Enter Room ID"
            className="px-3 py-2 border border-gray-300 rounded"
          />
          <Button variant="secondary" onClick={handleJoinById}>Join by ID</Button>
          <Button variant="secondary" onClick={loadRooms}>Refresh</Button>
        </div>
      </div>

      {error && (
        <div className="mb-3 text-sm text-red-600">{error}</div>
      )}

      {isLoading ? (
        <div className="space-y-2 animate-pulse">
          <div className="h-12 bg-gray-100 rounded" />
          <div className="h-12 bg-gray-100 rounded" />
          <div className="h-12 bg-gray-100 rounded" />
        </div>
      ) : (
        <div className="space-y-2">
          {rooms.map((room) => (
            <div key={room.id} className="p-3 border rounded-lg flex items-center justify-between">
              <div className="min-w-0">
                <p className="font-medium truncate">{room.name || 'Untitled Room'}</p>
                <p className="text-sm text-gray-500">{room.type}</p>
                {Array.isArray(room.participants) && (
                  <p className="text-xs text-gray-400 mt-1">{room.participants.length} participant{room.participants.length > 1 ? 's' : ''}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button variant="secondary" onClick={() => navigate(`/room/${room.id}`)}>Open</Button>
                <Button onClick={() => handleJoin(room.id)}>Join</Button>
              </div>
            </div>
          ))}
          {rooms.length === 0 && (
            <div className="text-sm text-gray-500">
              No rooms found. Create one to get started.
            </div>
          )}
        </div>
      )}
    </AppLayout>
  );
};

export default Rooms;


