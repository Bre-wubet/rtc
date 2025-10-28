/**
 * CreateRoom Page
 * Create a new room
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/shared/Button.jsx';
import AppLayout from '../components/layout/AppLayout.jsx';
import roomApi from '../api/roomApi.js';
import { ROOM_TYPE } from '../utils/constants.js';
import authApi from '../api/authApi.js';

const CreateRoom = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    type: ROOM_TYPE.MANY_TO_MANY,
    isPrivate: false,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [selectedRoomId, setSelectedRoomId] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const payload = {
        ...formData,
        participantIds: selectedUsers.map((u) => u.id),
      };
      const room = await roomApi.createRoom(payload);
      navigate(`/room/${room.id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create room');
    } finally {
      setIsLoading(false);
    }
  };

  // Load my rooms for picking users from
  useEffect(() => {
    const loadRooms = async () => {
      try {
        const list = await roomApi.getMyRooms();
        setRooms(Array.isArray(list) ? list : []);
      } catch {}
    };
    loadRooms();
  }, []);

  // Debounced user search
  useEffect(() => {
    if (!searchQuery) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await authApi.searchUsers(searchQuery, 10);
        if (!cancelled) setSearchResults(res || []);
      } catch {
        if (!cancelled) setSearchResults([]);
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [searchQuery]);

  const selectedIds = useMemo(() => new Set(selectedUsers.map((u) => u.id)), [selectedUsers]);

  const addUser = (u) => {
    if (!u?.id || selectedIds.has(u.id)) return;
    setSelectedUsers((prev) => [...prev, { id: u.id, username: u.username, avatarUrl: u.avatarUrl }]);
  };

  const removeUser = (id) => {
    setSelectedUsers((prev) => prev.filter((u) => u.id !== id));
  };

  const handleSelectRoom = (roomId) => {
    setSelectedRoomId(roomId);
    const room = rooms.find((r) => r.id === roomId);
    if (!room) return;
    const participants = (room.participants || [])
      .map((p) => p.user || p)
      .filter((u) => u && u.id);
    const toAdd = participants.filter((u) => !selectedIds.has(u.id));
    if (toAdd.length) {
      setSelectedUsers((prev) => [
        ...prev,
        ...toAdd.map((u) => ({ id: u.id, username: u.username, avatarUrl: u.avatarUrl })),
      ]);
    }
  };

  return (
    <AppLayout hideSidebar title="Create Room">
      <div className="max-w-2xl mx-auto w-full bg-white rounded-lg shadow-lg p-8 mt-10">
        <h1 className="text-3xl font-bold text-center mb-8">Create Room</h1>

        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Room Name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Enter room name"
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Room Type
            </label>
            <select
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

          <div className="flex items-center">
            <input
              type="checkbox"
              id="isPrivate"
              checked={formData.isPrivate}
              onChange={(e) => setFormData({ ...formData, isPrivate: e.target.checked })}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <label htmlFor="isPrivate" className="ml-2 text-sm text-gray-700">
              Private Room
            </label>
          </div>

          {/* Participants picker */}
          <div className="grid md:grid-cols-2 gap-4">
            {/* Search usernames */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Add participants by username</label>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search users..."
                className="w-full px-3 py-2 border border-gray-300 rounded"
              />
              {isSearching ? (
                <div className="mt-2 text-sm text-gray-500">Searching...</div>
              ) : (
                !!searchResults.length && (
                  <div className="mt-2 max-h-40 overflow-auto border rounded divide-y">
                    {searchResults.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => addUser(u)}
                        className="w-full text-left px-3 py-2 hover:bg-gray-50 flex items-center justify-between"
                      >
                        <span className="truncate">{u.username}</span>
                        {selectedIds.has(u.id) && (
                          <span className="text-xs text-green-600">Added</span>
                        )}
                      </button>
                    ))}
                  </div>
                )
              )}
            </div>

            {/* Pick users from an existing room */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Pick from one of your rooms</label>
              <select
                value={selectedRoomId}
                onChange={(e) => handleSelectRoom(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded"
              >
                <option value="">Select room</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name || 'Untitled Room'} ({r.participants?.length || 0})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Selected users */}
          {!!selectedUsers.length && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Selected participants</label>
              <div className="flex flex-wrap gap-2">
                {selectedUsers.map((u) => (
                  <span key={u.id} className="inline-flex items-center gap-2 px-2 py-1 bg-gray-100 rounded-full text-sm">
                    <span className="truncate max-w-[160px]">{u.username}</span>
                    <button type="button" onClick={() => removeUser(u.id)} className="text-gray-500 hover:text-gray-700">
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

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

