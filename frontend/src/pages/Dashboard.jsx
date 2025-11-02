/**
 * Dashboard Page
 * Main dashboard showing user's rooms, statistics, and quick actions
 */
import { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore.js';
import useSocketStore from '../store/useSocketStore.js';
import useCallStore from '../store/useCallStore.js';
import usePeerStore from '../store/usePeerStore.js';
import roomApi from '../api/roomApi.js';
import AppLayout from '../components/layout/AppLayout.jsx';
import RoomCard from '../components/room/RoomCard.jsx';
import Button from '../components/shared/Button.jsx';
import { ROOM_TYPE } from '../utils/constants.js';
import useNotificationStore from '../store/useNotificationStore.js';
import ContactList from '../components/contacts/ContactList.jsx';
import { authApi } from '../api/authApi.js';

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { isConnected } = useSocketStore();
  const { currentCall } = useCallStore();
  const { isCallActive } = usePeerStore();
  const { success, error: showError } = useNotificationStore();

  const [rooms, setRooms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [sortBy, setSortBy] = useState('RECENT'); // RECENT, NAME, PARTICIPANTS
  const [contacts, setContacts] = useState([]);
  const [isLoadingContacts, setIsLoadingContacts] = useState(false);
  const [selectedRooms, setSelectedRooms] = useState(new Set());
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Load user's rooms
  useEffect(() => {
    const loadRooms = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const userRooms = await roomApi.getMyRooms();
        setRooms(userRooms || []);
      } catch (err) {
        console.error('Error loading rooms:', err);
        setError(err.response?.data?.message || 'Failed to load rooms');
        showError('Failed to load rooms. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };

    if (user) {
      loadRooms();
    }
  }, [user, showError]);

  // Load contacts
  const loadContacts = async () => {
    setIsLoadingContacts(true);
    try {
      const onlineContacts = await authApi.getOnlineContacts();
      setContacts(onlineContacts || []);
    } catch (err) {
      console.error('Error loading contacts:', err);
      // Don't show error for contacts, just log it
    } finally {
      setIsLoadingContacts(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadContacts();
    }
  }, [user]);

  // Filter and sort rooms
  const filteredAndSortedRooms = useMemo(() => {
    let filtered = rooms;

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (room) =>
          room.name?.toLowerCase().includes(query) ||
          room.description?.toLowerCase().includes(query)
      );
    }

    // Filter by type
    if (filterType !== 'ALL') {
      filtered = filtered.filter((room) => room.type === filterType);
    }

    // Sort rooms
    const sorted = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'NAME':
          return (a.name || '').localeCompare(b.name || '');
        case 'PARTICIPANTS':
          const aCount = a.participants?.filter((p) => !p.leftAt).length || 0;
          const bCount = b.participants?.filter((p) => !p.leftAt).length || 0;
          return bCount - aCount;
        case 'RECENT':
        default:
          return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
      }
    });

    return sorted;
  }, [rooms, searchQuery, filterType, sortBy]);

  // Statistics
  const stats = useMemo(() => {
    const activeRooms = rooms.filter((r) => {
      const participantCount = r.participants?.filter((p) => !p.leftAt).length || 0;
      return participantCount > 1; // More than just the creator
    });

    const privateRooms = rooms.filter((r) => r.isPrivate).length;
    const publicRooms = rooms.filter((r) => !r.isPrivate).length;

    const roomTypes = {
      ONE_TO_ONE: rooms.filter((r) => r.type === ROOM_TYPE.ONE_TO_ONE).length,
      MANY_TO_MANY: rooms.filter((r) => r.type === ROOM_TYPE.MANY_TO_MANY).length,
      ONE_TO_MANY: rooms.filter((r) => r.type === ROOM_TYPE.ONE_TO_MANY).length,
      MANY_TO_ONE: rooms.filter((r) => r.type === ROOM_TYPE.MANY_TO_ONE).length,
    };

    return {
      total: rooms.length,
      active: activeRooms.length,
      private: privateRooms,
      public: publicRooms,
      types: roomTypes,
    };
  }, [rooms]);

  // Handle room deletion
  const handleDeleteRoom = useCallback(
    async (roomId) => {
      try {
        const ok = window.confirm('Are you sure you want to delete this room? This action cannot be undone.');
        if (!ok) return;

        await roomApi.deleteRoom(roomId);
        setRooms((prev) => prev.filter((r) => r.id !== roomId));
        setSelectedRooms((prev) => {
          const next = new Set(prev);
          next.delete(roomId);
          return next;
        });
        success('Room deleted successfully');
      } catch (err) {
        const errorMsg = err.response?.data?.message || 'Failed to delete room';
        showError(errorMsg);
        console.error('Error deleting room:', err);
      }
    },
    [success, showError]
  );

  // Handle room selection toggle
  const handleToggleRoomSelection = useCallback((roomId) => {
    setSelectedRooms((prev) => {
      const next = new Set(prev);
      if (next.has(roomId)) {
        next.delete(roomId);
      } else {
        next.add(roomId);
      }
      return next;
    });
  }, []);

  // Get rooms where user is HOST (can be deleted)
  const deletableRooms = useMemo(() => {
    if (!user?.id) return [];
    return filteredAndSortedRooms.filter((room) => {
      if (!room?.participants || !Array.isArray(room.participants)) {
        console.warn('[Dashboard] Room has no participants array:', room?.id);
        return false;
      }
      
      // Get active participants (those who haven't left)
      const activeParticipants = room.participants.filter((p) => !p.leftAt);
      
      // Check if current user is HOST among active participants
      const isHost = activeParticipants.some((p) => {
        const participantUserId = p.userId || p.user?.id || p.id;
        const isCurrentUser = participantUserId === user.id;
        const isHostRole = p.role === 'HOST';
        return isCurrentUser && isHostRole;
      });
      
      if (isHost) {
        console.debug(`[Dashboard] Room ${room.id} is deletable - user is HOST`);
      }
      
      return isHost;
    });
  }, [filteredAndSortedRooms, user?.id]);

  // Select/Deselect all deletable rooms
  const handleSelectAll = useCallback(() => {
    if (selectedRooms.size === deletableRooms.length) {
      setSelectedRooms(new Set());
    } else {
      setSelectedRooms(new Set(deletableRooms.map((room) => room.id)));
    }
  }, [selectedRooms.size, deletableRooms]);

  // Handle bulk delete using the new bulk delete endpoint
  const handleBulkDelete = useCallback(async () => {
    if (selectedRooms.size === 0) return;

    const roomCount = selectedRooms.size;
    const confirmMessage =
      roomCount === 1
        ? 'Are you sure you want to delete this room? This action cannot be undone.'
        : `Are you sure you want to delete ${roomCount} rooms? This action cannot be undone.`;

    const ok = window.confirm(confirmMessage);
    if (!ok) return;

    setIsDeleting(true);
    const roomIds = Array.from(selectedRooms);

    try {
      // Use bulk delete endpoint for better performance
      const result = await roomApi.bulkDeleteRooms(roomIds);
      
      const successCount = result?.deleted?.length || 0;
      const failCount = result?.failed?.length || 0;

      // Remove successfully deleted rooms from the list
      if (successCount > 0) {
        const deletedIds = new Set(result.deleted);
        setRooms((prev) => prev.filter((r) => !deletedIds.has(r.id)));
      }

      // Clear selection and exit mode
      setSelectedRooms(new Set());
      setIsSelectionMode(false);
      setIsDeleting(false);

      // Show results with detailed error messages
      if (successCount > 0 && failCount === 0) {
        success(`${successCount} room${successCount > 1 ? 's' : ''} deleted successfully`);
      } else if (successCount > 0 && failCount > 0) {
        const errors = result.failed || [];
        const errorDetails = errors
          .map((e) => {
            const room = rooms.find((r) => r.id === e.roomId);
            const roomName = room?.name || e.roomId;
            return `• ${roomName}: ${e.error}`;
          })
          .join('\n');
        const errorMessage = `${successCount} room${successCount > 1 ? 's' : ''} deleted successfully.\n\n${failCount} room${failCount > 1 ? 's' : ''} failed:\n${errorDetails}`;
        showError(errorMessage);
        console.error('Bulk delete partial errors:', errors);
      } else {
        const errors = result?.failed || [];
        const errorDetails = errors
          .map((e) => {
            const room = rooms.find((r) => r.id === e.roomId);
            const roomName = room?.name || e.roomId;
            return `• ${roomName}: ${e.error}`;
          })
          .join('\n');
        const errorMessage = `Failed to delete rooms:\n${errorDetails || 'Unknown error occurred'}`;
        showError(errorMessage);
        console.error('Bulk delete errors:', errors);
      }
    } catch (err) {
      setIsDeleting(false);
      const errorMsg = err.response?.data?.message || err.message || 'Failed to delete rooms';
      showError(errorMsg);
      console.error('Bulk delete error:', err);
    }
  }, [selectedRooms, rooms, success, showError]);

  // Exit selection mode
  const handleExitSelectionMode = useCallback(() => {
    setIsSelectionMode(false);
    setSelectedRooms(new Set());
  }, []);

  // Handle room join
  const handleJoinRoom = useCallback(
    (roomId) => {
      navigate(`/room/${roomId}`);
    },
    [navigate]
  );

  return (
    <AppLayout title="Dashboard">
      <div className="max-w-7xl mx-auto w-full space-y-8">
        {/* Header Section */}
        <div className="mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Welcome back{user?.username ? `, ${user.username}` : ''}!
              </h1>
              <p className="text-gray-600 mt-1">Manage your rooms and start conversations</p>
            </div>
            <div className="flex items-center gap-3">
              {/* Connection Status */}
              <div
                className={`px-3 py-1.5 rounded-full text-xs font-medium ${
                  isConnected
                    ? 'bg-green-100 text-green-700'
                    : 'bg-gray-100 text-gray-700'
                }`}
                title={isConnected ? 'Connected' : 'Disconnected'}
              >
                {isConnected ? '● Online' : '○ Offline'}
              </div>
              {isCallActive && (
                <div className="px-3 py-1.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                  ● In Call
                </div>
              )}
              <Button onClick={() => navigate('/create-room')}>
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Create Room
              </Button>
            </div>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard
            title="Total Rooms"
            value={stats.total}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            }
            color="blue"
          />
          <StatCard
            title="Active Rooms"
            value={stats.active}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            }
            color="green"
          />
          <StatCard
            title="Private Rooms"
            value={stats.private}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            }
            color="purple"
          />
          <StatCard
            title="Public Rooms"
            value={stats.public}
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
              </svg>
            }
            color="orange"
          />
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow-md p-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <svg
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  placeholder="Search rooms by name or description..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Filter by Type */}
            <div className="sm:w-48">
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Types</option>
                <option value={ROOM_TYPE.ONE_TO_ONE}>One-to-One</option>
                <option value={ROOM_TYPE.ONE_TO_MANY}>One-to-Many</option>
                <option value={ROOM_TYPE.MANY_TO_ONE}>Many-to-One</option>
                <option value={ROOM_TYPE.MANY_TO_MANY}>Many-to-Many</option>
              </select>
            </div>

            {/* Sort By */}
            <div className="sm:w-40">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="RECENT">Recent</option>
                <option value="NAME">Name</option>
                <option value="PARTICIPANTS">Participants</option>
              </select>
            </div>
          </div>

          {/* Selection Mode Controls */}
          {isSelectionMode && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="flex items-center justify-between gap-4 mb-2">
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleSelectAll}
                    className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                    disabled={deletableRooms.length === 0}
                  >
                    {selectedRooms.size === deletableRooms.length && deletableRooms.length > 0
                      ? 'Deselect All'
                      : 'Select All'}
                  </button>
                  <span className="text-sm text-gray-600">
                    {selectedRooms.size} of {deletableRooms.length} deletable room
                    {deletableRooms.length !== 1 ? 's' : ''} selected
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={handleExitSelectionMode}>
                    Cancel
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={handleBulkDelete}
                    disabled={selectedRooms.size === 0 || isDeleting}
                    isLoading={isDeleting}
                  >
                    Delete Selected ({selectedRooms.size})
                  </Button>
                </div>
              </div>
              {deletableRooms.length < filteredAndSortedRooms.length && (
                <div className="text-xs text-amber-600 bg-amber-50 p-2 rounded">
                  <svg
                    className="w-4 h-4 inline mr-1"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Only rooms where you are the host can be deleted. Some rooms are not available for deletion.
                </div>
              )}
            </div>
          )}

          {/* Bulk Actions Toggle */}
          {!isSelectionMode && filteredAndSortedRooms.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <button
                onClick={() => setIsSelectionMode(true)}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                Select Rooms to Delete
              </button>
            </div>
          )}
        </div>

        {/* Error State */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <div className="flex items-center">
              <svg className="w-5 h-5 text-red-600 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clipRule="evenodd"
                />
              </svg>
              <p className="text-red-800">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="ml-auto text-red-600 hover:text-red-800 underline text-sm"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
          </div>
        ) : filteredAndSortedRooms.length === 0 ? (
          /* Empty State */
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <svg
              className="mx-auto h-12 w-12 text-gray-400 mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
              />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {searchQuery || filterType !== 'ALL' ? 'No rooms found' : "You don't have any rooms yet"}
            </h3>
            <p className="text-gray-600 mb-4">
              {searchQuery || filterType !== 'ALL'
                ? 'Try adjusting your search or filters'
                : 'Get started by creating your first room'}
            </p>
            {!searchQuery && filterType === 'ALL' && (
              <Button onClick={() => navigate('/create-room')}>Create Your First Room</Button>
            )}
          </div>
        ) : (
          /* Rooms Table */
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    {isSelectionMode && (
                      <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <span className="sr-only">Select</span>
                      </th>
                    )}
                    <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Participants
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Room Name
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Type
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Privacy
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Members
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Updated
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Host
                    </th>
                    <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredAndSortedRooms.map((room) => (
                    <RoomCard
                      key={room.id}
                      room={room}
                      currentUserId={user?.id}
                      onJoin={handleJoinRoom}
                      onDelete={handleDeleteRoom}
                      isSelectionMode={isSelectionMode}
                      isSelected={selectedRooms.has(room.id)}
                      onToggleSelection={handleToggleRoomSelection}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Results Count */}
        {!isLoading && filteredAndSortedRooms.length > 0 && (
          <div className="mt-6 text-center text-sm text-gray-600">
            Showing {filteredAndSortedRooms.length} of {rooms.length} room{rooms.length !== 1 ? 's' : ''}
          </div>
        )}

        {/* Contacts Section */}
        <div className="mt-8">
          <ContactList contacts={contacts} isLoading={isLoadingContacts} onRefresh={loadContacts} />
        </div>
      </div>
    </AppLayout>
  );
};

// Stat Card Component
const StatCard = ({ title, value, icon, color = 'blue' }) => {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    purple: 'bg-purple-50 text-purple-600',
    orange: 'bg-orange-50 text-orange-600',
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
          <p className="text-3xl font-bold text-gray-900">{value}</p>
        </div>
        <div className={`${colorClasses[color]} rounded-full p-3`}>{icon}</div>
      </div>
    </div>
  );
};

export default Dashboard;
