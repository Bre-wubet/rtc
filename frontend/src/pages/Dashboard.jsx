/**
 * Dashboard Page
 * User's main dashboard with rooms and contacts
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore.js';
import useSocketStore from '../store/useSocketStore.js';
import Button from '../components/shared/Button.jsx';
import Avatar from '../components/shared/Avatar.jsx';
import roomApi from '../api/roomApi.js';
import VoiceCallButton from '../components/call/VoiceCallButton.jsx';
import VideoCallButton from '../components/call/VideoCallButton.jsx';
import authApi from '../api/authApi.js';
import { SOCKET_EVENTS } from '../utils/constants.js';

const Dashboard = () => {
  const { user, logout } = useAuthStore();
  const { isConnected } = useSocketStore();
  const { on, off } = useSocketStore();
  const navigate = useNavigate();
  const [rooms, setRooms] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [showAllContacts, setShowAllContacts] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingRooms, setIsLoadingRooms] = useState(false);
  const [isLoadingContacts, setIsLoadingContacts] = useState(false);
  const [roomsError, setRoomsError] = useState(null);
  const [contactsError, setContactsError] = useState(null);
  const [contactsQuery, setContactsQuery] = useState('');

  useEffect(() => {
    const loadRooms = async () => {
      setIsLoadingRooms(true);
      setRoomsError(null);
      try {
        const list = await roomApi.getMyRooms();
        setRooms(list || []);
      } catch (error) {
        setRoomsError('Failed to load rooms');
        console.error('Error loading rooms:', error);
      } finally {
        setIsLoadingRooms(false);
      }
    };

    const loadContacts = async () => {
      setIsLoadingContacts(true);
      setContactsError(null);
      try {
        const list = await authApi.getOnlineContacts();
        setContacts(list || []);
      } catch (error) {
        setContactsError('Failed to load contacts');
        console.error('Error loading contacts:', error);
      } finally {
        setIsLoadingContacts(false);
      }
    };

    loadRooms();
    loadContacts();

    const interval = setInterval(loadContacts, 20000);
    return () => clearInterval(interval);
  }, []);

  // Keep rooms reactive to socket changes
  useEffect(() => {
    const refreshRooms = async () => {
      try {
        const list = await roomApi.getMyRooms();
        setRooms(list || []);
      } catch {}
    };

    on(SOCKET_EVENTS.ROOM_JOINED, refreshRooms);
    on(SOCKET_EVENTS.ROOM_LEFT, refreshRooms);
    on(SOCKET_EVENTS.PARTICIPANT_JOINED, refreshRooms);
    on(SOCKET_EVENTS.PARTICIPANT_LEFT, refreshRooms);

    return () => {
      off(SOCKET_EVENTS.ROOM_JOINED, refreshRooms);
      off(SOCKET_EVENTS.ROOM_LEFT, refreshRooms);
      off(SOCKET_EVENTS.PARTICIPANT_JOINED, refreshRooms);
      off(SOCKET_EVENTS.PARTICIPANT_LEFT, refreshRooms);
    };
  }, [on, off]);

  const handleRefresh = async () => {
    setIsLoadingRooms(true);
    setIsLoadingContacts(true);
    try {
      const [listRooms, listContacts] = await Promise.all([
        roomApi.getMyRooms(),
        authApi.getOnlineContacts(),
      ]);
      setRooms(listRooms || []);
      setContacts(listContacts || []);
    } catch (e) {
    } finally {
      setIsLoadingRooms(false);
      setIsLoadingContacts(false);
    }
  };

  // Derive contacts from rooms (includes offline) when toggled
  const derivedContactsFromRooms = (() => {
    const seen = new Set();
    const list = [];
    (rooms || []).forEach((room) => {
      (room.participants || []).forEach((p) => {
        const u = p.user || p; // backend may return nested user or flat
        if (!u || u.id === user?.id) return;
        if (!seen.has(u.id)) {
          seen.add(u.id);
          list.push({
            id: u.id,
            username: u.username,
            avatarUrl: u.avatarUrl,
            status: u.status || 'OFFLINE',
          });
        }
      });
    });
    return list;
  })();

  const contactsSource = showAllContacts ? derivedContactsFromRooms : contacts;

  const filteredContacts = contactsQuery
    ? (searchResults.length
        ? searchResults
        : contactsSource.filter((c) =>
            (c.username || '').toLowerCase().includes(contactsQuery.toLowerCase())
          ))
    : contactsSource;

  const handleJoinRoom = async (roomId) => {
    try {
      await roomApi.joinRoom(roomId);
      navigate(`/room/${roomId}`);
    } catch (error) {
      console.error('Error joining room:', error);
    }
  };

  // Debounced user search (server-side) to include offline contacts
  useEffect(() => {
    if (!contactsQuery) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await authApi.searchUsers(contactsQuery, 20);
        if (!cancelled) setSearchResults(res || []);
      } catch (e) {
        if (!cancelled) setSearchResults([]);
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [contactsQuery]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h1 className="text-2xl font-bold">WebRTC App</h1>
            <span
              className={`px-3 py-1 rounded-full text-xs font-medium ${
                isConnected ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
              }`}
            >
              {isConnected ? 'Online' : 'Offline'}
            </span>
          </div>

          <div className="flex items-center space-x-4">
            <Avatar
              src={user?.avatarUrl}
              name={user?.username}
              size="sm"
              status={user?.status || 'ONLINE'}
            />
            <span className="text-gray-700">{user?.username}</span>
            <Button variant="secondary" onClick={handleRefresh}>
              Refresh
            </Button>
            <Button variant="ghost" onClick={handleLogout}>
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Rooms */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Rooms</h2>
            {roomsError && (
              <div className="mb-3 text-sm text-red-600">{roomsError}</div>
            )}
            {isLoadingRooms ? (
              <div className="space-y-2 animate-pulse">
                <div className="h-12 bg-gray-100 rounded" />
                <div className="h-12 bg-gray-100 rounded" />
                <div className="h-12 bg-gray-100 rounded" />
              </div>
            ) : (
              <div className="space-y-2">
                {rooms.map((room) => (
                  <div
                    key={room.id}
                    className="p-3 border rounded-lg flex items-center justify-between"
                  >
                    <div className="cursor-pointer" onClick={() => navigate(`/room/${room.id}`)}>
                      <p className="font-medium">{room.name || 'Untitled Room'}</p>
                      <p className="text-sm text-gray-500">{room.type}</p>
                      {Array.isArray(room.participants) && room.participants.length > 0 && (
                        <p className="text-xs text-gray-400 mt-1">
                          {room.participants.length} participant{room.participants.length > 1 ? 's' : ''}
                        </p>
                      )}
                    </div>
                    <Button onClick={() => handleJoinRoom(room.id)}>Join</Button>
                  </div>
                ))}
                {rooms.length === 0 && (
                  <div className="text-sm text-gray-500">
                    No rooms yet. Create one to get started.
                    <div className="mt-3">
                      <Button onClick={() => navigate('/create-room')}>Create Room</Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Contacts */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">
                {showAllContacts ? 'Contacts (all from your rooms)' : 'Online Contacts'}
              </h2>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={showAllContacts}
                  onChange={(e) => setShowAllContacts(e.target.checked)}
                  className="w-4 h-4"
                />
                Show all
              </label>
            </div>
            <div className="mb-3">
              <input
                type="text"
                value={contactsQuery}
                onChange={(e) => setContactsQuery(e.target.value)}
                placeholder="Search contacts..."
                className="w-full px-3 py-2 border border-gray-300 rounded"
              />
            </div>
            {contactsError && (
              <div className="mb-3 text-sm text-red-600">{contactsError}</div>
            )}
            {isLoadingContacts ? (
              <div className="space-y-2 animate-pulse">
                <div className="h-12 bg-gray-100 rounded" />
                <div className="h-12 bg-gray-100 rounded" />
                <div className="h-12 bg-gray-100 rounded" />
              </div>
            ) : (
              <div className="space-y-2">
                {filteredContacts.map((c) => (
                <div key={c.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Avatar src={c.avatarUrl} name={c.username} size="sm" status={c.status} />
                    <div>
                      <p className="font-medium">{c.username}</p>
                      <p className="text-xs text-gray-500">{c.status?.replace('_', ' ').toLowerCase()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <VoiceCallButton targetUserId={c.id} />
                    <VideoCallButton targetUserId={c.id} />
                  </div>
                </div>
                ))}
                {filteredContacts.length === 0 && (
                  <div className="text-sm text-gray-500">No contacts found</div>
                )}
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
            <div className="space-y-2">
              <Button
                className="w-full"
                onClick={() => navigate('/create-room')}
              >
                Create Room
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;

