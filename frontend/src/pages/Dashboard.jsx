/**
 * Dashboard Page
 * User's main dashboard with rooms and contacts
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore.js';
import useSocketStore from '../store/useSocketStore.js';
import Button from '../components/shared/Button.jsx';
import Avatar from '../components/shared/Avatar.jsx';
import AppLayout from '../components/layout/AppLayout.jsx';
import roomApi from '../api/roomApi.js';
import VoiceCallButton from '../components/call/VoiceCallButton.jsx';
import VideoCallButton from '../components/call/VideoCallButton.jsx';
import authApi from '../api/authApi.js';
import { SOCKET_EVENTS } from '../utils/constants.js';

const StatPill = ({ label, value, color = 'bg-blue-50 text-blue-700' }) => (
  <div className={`px-3 py-2 rounded-lg text-xs font-medium ${color} border`}>{label}: <span className="ml-1 font-semibold">{value}</span></div>
);

const SectionCard = ({ title, action, children }) => (
  <div className="bg-white rounded-xl shadow-sm border">
    <div className="px-5 py-4 border-b flex items-center justify-between">
      <h2 className="text-base font-semibold text-gray-900">{title}</h2>
      {action}
    </div>
    <div className="p-5">{children}</div>
  </div>
);

const EmptyState = ({ title, subtitle, action }) => (
  <div className="text-center py-10">
    <div className="mx-auto w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center">
      <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3M3 11h18M5 19h14a2 2 0 002-2v-6H3v6a2 2 0 002 2z"/></svg>
    </div>
    <h3 className="mt-4 text-sm font-semibold text-gray-900">{title}</h3>
    <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
    <div className="mt-4">{action}</div>
  </div>
);

const Dashboard = () => {
  const { user, logout } = useAuthStore();
  const { isConnected, on, off, emit } = useSocketStore();
  const navigate = useNavigate();
  const [rooms, setRooms] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [suggested, setSuggested] = useState([]);
  const [showAllContacts, setShowAllContacts] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingRooms, setIsLoadingRooms] = useState(false);
  const [isLoadingContacts, setIsLoadingContacts] = useState(false);
  const [isLoadingSuggested, setIsLoadingSuggested] = useState(false);
  const [roomsError, setRoomsError] = useState(null);
  const [contactsError, setContactsError] = useState(null);
  const [contactsQuery, setContactsQuery] = useState('');
  const [pendingInvitations, setPendingInvitations] = useState([]);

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

    // Increase refresh interval to reduce rate limiting issues
    // const interval = setInterval(loadContacts, 20000);
    // return () => clearInterval(interval);
  }, []);

  // Always load suggested users (for display when no contacts)
  useEffect(() => {
    const loadSuggestions = async () => {
      if (isLoadingContacts) return;
      setIsLoadingSuggested(true);
      try {
        // Load a large set to approximate "all" users; backend limits apply
        const list = await authApi.searchUsers('', 100);
        const filtered = (list || [])
          .filter((u) => u?.id && u.id !== user?.id)
          .map((u) => ({
            ...u,
            status: u.status || 'OFFLINE', // Preserve status from backend, default to OFFLINE
          }));
        setSuggested(filtered);
      } catch (e) {
        console.error('Error loading suggested users:', e);
        setSuggested([]);
      } finally {
        setIsLoadingSuggested(false);
      }
    };
    loadSuggestions();
  }, [isLoadingContacts, user?.id]);

  // Keep rooms reactive to socket changes
  useEffect(() => {
    let timeoutId;
    
    const refreshRooms = async () => {
      try {
        const list = await roomApi.getMyRooms();
        setRooms(list || []);
      } catch {}
    };

    // Debounce socket event handlers to prevent rapid-fire API calls
    const debouncedRefresh = () => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(refreshRooms, 1000); // Wait 1s before refreshing
    };

    on(SOCKET_EVENTS.ROOM_JOINED, debouncedRefresh);
    on(SOCKET_EVENTS.ROOM_LEFT, debouncedRefresh);
    on(SOCKET_EVENTS.PARTICIPANT_JOINED, debouncedRefresh);
    on(SOCKET_EVENTS.PARTICIPANT_LEFT, debouncedRefresh);

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      off(SOCKET_EVENTS.ROOM_JOINED, debouncedRefresh);
      off(SOCKET_EVENTS.ROOM_LEFT, debouncedRefresh);
      off(SOCKET_EVENTS.PARTICIPANT_JOINED, debouncedRefresh);
      off(SOCKET_EVENTS.PARTICIPANT_LEFT, debouncedRefresh);
    };
  }, [on, off]);

  // Listen for room invitations
  useEffect(() => {
    if (!isConnected) return;

    const handleRoomInvitation = (data) => {
      const { room, invitedBy } = data || {};
      if (!room?.id) return;
      
      setPendingInvitations((prev) => {
        // Avoid duplicates
        if (prev.some((inv) => inv.room.id === room.id)) return prev;
        return [...prev, { room, invitedBy, timestamp: new Date() }];
      });
    };

    const handleInvitationAccepted = (data) => {
      // If we invited someone and they accepted, remove from pending (if we track sent invites)
      // For now, just refresh rooms
      roomApi.getMyRooms().then((list) => setRooms(list || [])).catch(() => {});
    };

    on(SOCKET_EVENTS.ROOM_INVITATION, handleRoomInvitation);
    on(SOCKET_EVENTS.ROOM_INVITATION_ACCEPTED, handleInvitationAccepted);

    return () => {
      off(SOCKET_EVENTS.ROOM_INVITATION, handleRoomInvitation);
      off(SOCKET_EVENTS.ROOM_INVITATION_ACCEPTED, handleInvitationAccepted);
    };
  }, [isConnected, on, off]);

  const handleAcceptInvitation = async (invitation) => {
    try {
      const { room } = invitation;
      if (!room?.id) {
        alert('Invalid room invitation');
        return;
      }

      // Join via REST API
      await roomApi.joinRoom(room.id);

      // Emit socket join event to join the socket.io room
      if (isConnected && emit) {
        emit(SOCKET_EVENTS.JOIN_ROOM, { roomId: room.id });
      }

      // Remove from pending invitations
      setPendingInvitations((prev) => prev.filter((inv) => inv.room.id !== room.id));

      // Navigate to the room
      navigate(`/room/${room.id}`);
    } catch (error) {
      console.error('Error accepting invitation:', error);
      const errorMsg = error?.response?.data?.message || error?.message || 'Failed to join room';
      alert(errorMsg);
    }
  };

  const handleDeclineInvitation = (invitation) => {
    setPendingInvitations((prev) => prev.filter((inv) => inv.room.id !== invitation.room.id));
  };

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
  const derivedContactsFromRooms = useMemo(() => {
    const seen = new Set();
    const list = [];
    (rooms || []).forEach((room) => {
      (room.participants || []).forEach((p) => {
        const u = p.user || p;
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
  }, [rooms, user?.id]);

  // Merge contacts and all users, prioritizing contacts
  const contactsSource = useMemo(() => {
    const allUsers = new Map();
    
    // Add all suggested users (all registered users)
    suggested.forEach((u) => {
      if (u?.id && u.id !== user?.id) {
        allUsers.set(u.id, { ...u, isContact: false });
      }
    });
    
    // Override with actual contacts (mark as contacts)
    contacts.forEach((c) => {
      if (c?.id) {
        allUsers.set(c.id, { ...c, isContact: true });
      }
    });
    
    // Override with derived contacts from rooms if showAllContacts is enabled
    if (showAllContacts) {
      derivedContactsFromRooms.forEach((c) => {
        if (c?.id) {
          allUsers.set(c.id, { ...c, isContact: true });
        }
      });
    }
    
    return Array.from(allUsers.values());
  }, [showAllContacts, derivedContactsFromRooms, contacts, suggested, user?.id]);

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

  const handleInvite = async (targetUserId, username) => {
    try {
      const room = await roomApi.createRoom({
        name: username ? `${user?.username || 'Me'} + ${username}` : undefined,
        type: 'ONE_TO_ONE',
        participantIds: [targetUserId],
      });
      if (room?.id) {
        navigate(`/room/${room.id}`);
      } else if (room) {
        navigate(`/room/${room}`);
      }
    } catch (error) {
      console.error('Error inviting user:', error);
    }
  };

  const handleDeleteRoom = async (roomId) => {
    if (!roomId) return;
    const ok = window.confirm('Delete this room? This action cannot be undone.');
    if (!ok) return;
    try {
      await roomApi.deleteRoom(roomId);
      // Refresh rooms list after deletion
      const list = await roomApi.getMyRooms();
      setRooms(list || []);
    } catch (error) {
      const msg = error?.response?.data?.message || error?.message || 'Failed to delete room';
      console.error('Error deleting room:', msg);
      setRoomsError(msg);
      alert(msg);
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

  // Stats
  const stats = useMemo(() => ({
    rooms: rooms?.length || 0,
    contacts: contactsSource?.length || 0,
    online: (contactsSource || []).filter(c => (c.status || '').toUpperCase() === 'ONLINE').length,
  }), [rooms, contactsSource]);

  return (
    <AppLayout title="Let's Communicate">
      {/* Header row with connection + actions */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span
            className={`px-3 py-1 rounded-full text-xs font-medium ${
              isConnected ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
            }`}
            title={isConnected ? 'Connected to signaling server' : 'Disconnected'}
          >
            {isConnected ? 'Online' : 'Offline'}
          </span>
          <div className="hidden md:flex items-center gap-2">
            <StatPill label="Rooms" value={stats.rooms} />
            <StatPill label="Users" value={stats.contacts} color="bg-purple-50 text-purple-700" />
            <StatPill label="Active" value={stats.online} color="bg-green-50 text-green-700" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={handleRefresh}>Refresh</Button>
          <Button onClick={() => navigate('/create-room')}>Create Room</Button>
        </div>
      </div>

      {/* Pending Invitations */}
      {pendingInvitations.length > 0 && (
        <div className="mb-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-blue-900 mb-2">Pending Room Invitations</h3>
          <div className="space-y-2">
            {pendingInvitations.map((invitation, idx) => (
              <div key={invitation.room.id || idx} className="flex items-center justify-between p-3 bg-white rounded-lg border border-blue-200">
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{invitation.room.name || 'Untitled Room'}</p>
                  <p className="text-xs text-gray-600">
                    Invited by {invitation.invitedBy?.username || 'Unknown'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" onClick={() => handleAcceptInvitation(invitation)}>
                    Accept
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => handleDeclineInvitation(invitation)}>
                    Decline
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

         {/* Contacts */}
        <div className="lg:col-span-1">
          <SectionCard
            title={showAllContacts ? 'Users (from your rooms)' : 'All Users'}
            action={
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={showAllContacts}
                  onChange={(e) => setShowAllContacts(e.target.checked)}
                  className="w-4 h-4"
                />
                Show all
              </label>
            }
          >
            <div className="mb-3 relative">
              <input
                type="text"
                value={contactsQuery}
                onChange={(e) => setContactsQuery(e.target.value)}
                placeholder="Search users..."
                className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded"
              />
              <svg className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-4.35-4.35M10 18a8 8 0 100-16 8 8 0 000 16z"/></svg>
            </div>
            {contactsError && (
              <div className="mb-3 text-sm text-red-600">{contactsError}</div>
            )}
            {(isLoadingContacts || isLoadingSuggested) ? (
              <div className="space-y-2">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="h-12 bg-gray-100 rounded animate-pulse" />
                ))}
              </div>
            ) : (
              filteredContacts && filteredContacts.length > 0 ? (
                <div className="space-y-2">
                  {filteredContacts.map((c) => (
                    <div key={c.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50">
                      <div className="flex items-center space-x-3 min-w-0">
                        <Avatar src={c.avatarUrl} name={c.username} size="sm" status={c.status} />
                        <div className="min-w-0">
                          <p className="font-medium truncate">{c.username}</p>
                          <p className="text-xs text-gray-500 truncate">
                            {c.isContact 
                              ? ((c.status || 'offline').replace('_', ' ').toLowerCase()) 
                              : (c.email || c.status || 'offline')}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <VoiceCallButton targetUserId={c.id} />
                        <VideoCallButton targetUserId={c.id} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title={contactsQuery ? 'No matches found' : isLoadingSuggested ? 'Loading users...' : 'No users found'}
                  subtitle={contactsQuery ? 'Try a different search term.' : isLoadingSuggested ? 'Please wait while we load users.' : 'Unable to load users at this time.'}
                  action={<Button variant="secondary" onClick={handleRefresh}>Refresh</Button>}
                />
              )
            )}
          </SectionCard>
        </div>
        {/* Rooms (span 2 cols) */}
        <div className="lg:col-span-1">
          <SectionCard title="Your Rooms" action={
            <div className="hidden md:flex items-center gap-2">
              <Button variant="secondary" onClick={() => navigate('/rooms')}>Browse</Button>
            </div>
          }>
            {roomsError && (
              <div className="mb-3 text-sm text-red-600">{roomsError}</div>
            )}
            {isLoadingRooms ? (
              <div className="grid sm:grid-cols-2 xl:grid-cols-2 gap-4">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="h-28 rounded-lg bg-gray-100 animate-pulse" />
                ))}
              </div>
            ) : (
              rooms && rooms.length > 0 ? (
                <div className="grid sm:grid-cols-2 xl:grid-cols-2 gap-4">
                  {rooms.map((room, roomIdx) => {
                    // Create a unique key that includes room data to prevent duplicates
                    const uniqueKey = `room-${room.id}-${roomIdx}`;
                    return (
                    <div
                      key={uniqueKey}
                      className="p-4 border rounded-lg hover:shadow-sm transition flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium truncate">{room.name || 'Untitled Room'}</p>
                          <p className="text-xs text-gray-500">{room.type}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button size="sm" onClick={() => handleJoinRoom(room.id)}>Join</Button>
                          {(room.participants || []).some(p => (p.user?.id || p.id) === user?.id && p.role === 'HOST') && (
                            <Button size="sm" variant="danger" onClick={() => handleDeleteRoom(room.id)}>Delete</Button>
                          )}
                        </div>
                      </div>
                      {Array.isArray(room.participants) && room.participants.length > 0 ? (
                        <div className="flex -space-x-2 mt-1">
                          {room.participants.filter(p => !p.leftAt).slice(0, 5).map((p, idx) => {
                            const userId = p.user?.id || p.id;
                            const uniqueKey = `${room.id}-${userId}-${idx}`;
                            return (
                              <Avatar key={uniqueKey} src={(p.user?.avatarUrl || p.avatarUrl)} name={(p.user?.username || p.username)} size="xs" status={(p.user?.status || p.status)} />
                            );
                          })}
                          {room.participants.filter(p => !p.leftAt).length > 5 && (
                            <div className="w-6 h-6 rounded-full bg-gray-100 text-xs flex items-center justify-center border">+{room.participants.filter(p => !p.leftAt).length - 5}</div>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-gray-400">No participants yet</p>
                      )}
                    </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  title="No rooms yet"
                  subtitle="Create your first room to start calling and chatting."
                  action={<Button onClick={() => navigate('/create-room')}>Create Room</Button>}
                />
              )
            )}
          </SectionCard>
        </div>

        {/* Quick Actions */}
        <div className="lg:col-span-3 bottom-0 w-full">
          <SectionCard title="Quick Actions">
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
              <Button onClick={() => navigate('/create-room')} className="justify-start">
                <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd"/></svg>
                Create Room
              </Button>
              <Button variant="secondary" onClick={handleRefresh} className="justify-start">
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                Refresh Data
              </Button>
              <Button variant="secondary" onClick={() => navigate('/rooms')} className="justify-start">
                <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20"><path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z"/></svg>
                Browse Rooms
              </Button>
            </div>
          </SectionCard>
        </div>
      </div>
    </AppLayout>
  );
};

export default Dashboard;

