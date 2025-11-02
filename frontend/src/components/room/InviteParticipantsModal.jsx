/**
 * InviteParticipantsModal
 * Modal to search and add users to a room
 */
import { useEffect, useMemo, useState } from 'react';
import Modal from '../shared/Modal.jsx';
import Avatar from '../shared/Avatar.jsx';
import Button from '../shared/Button.jsx';
import { authApi } from '../../api/authApi.js';
import { roomApi } from '../../api/roomApi.js';
import useSocketStore from '../../store/useSocketStore.js';
import { SOCKET_EVENTS } from '../../utils/constants.js';

const InviteParticipantsModal = ({ isOpen, onClose, roomId, existingParticipantIds = [], onParticipantsAdded }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState(null);
  const { emit, on, off, isConnected } = useSocketStore();

  const existingIdsSet = useMemo(() => new Set(existingParticipantIds.filter(Boolean)), [existingParticipantIds]);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setResults([]);
      setSelectedIds(new Set());
    }
  }, [isOpen]);

  // Debounced user search
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    if (!query) {
      setResults([]);
      setIsSearching(false);
      return;
    }
    const t = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await authApi.searchUsers(query, 20);
        if (!cancelled) setResults(res || []);
      } catch (e) {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query, isOpen]);

  // Listen for socket events as backup/confirmation
  useEffect(() => {
    if (!isOpen || !isConnected) return;
    const handleSuccess = (data) => {
      if (data?.roomId !== roomId) return;
      // Socket event confirms the addition, refresh if callback provided
      if (onParticipantsAdded && data?.count > 0) {
        onParticipantsAdded(data);
      }
    };
    const handleAdded = (data) => {
      if (data?.roomId !== roomId) return;
      // Refresh participants list
      if (onParticipantsAdded) {
        onParticipantsAdded(data);
      }
    };
    on(SOCKET_EVENTS.PARTICIPANTS_ADDED_SUCCESS, handleSuccess);
    on(SOCKET_EVENTS.PARTICIPANTS_ADDED, handleAdded);
    return () => {
      off(SOCKET_EVENTS.PARTICIPANTS_ADDED_SUCCESS, handleSuccess);
      off(SOCKET_EVENTS.PARTICIPANTS_ADDED, handleAdded);
    };
  }, [isOpen, isConnected, roomId, on, off, onParticipantsAdded]);

  const toggleSelect = (userId) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
    setError(null); // Clear error when selection changes
  };

  const handleAdd = async () => {
    const participantIds = Array.from(selectedIds).filter((id) => !existingIdsSet.has(id));
    if (!participantIds.length) {
      setError('Please select at least one user to add');
      return;
    }

    setIsAdding(true);
    setError(null);

    try {
      // Use REST API for better error handling and immediate feedback
      const result = await roomApi.addParticipants(roomId, participantIds);
      
      if (result?.added && result.added.length > 0) {
        // Success - notify parent and close modal
        if (onParticipantsAdded) {
          onParticipantsAdded({ roomId, participants: result.room?.participants || [], added: result.added });
        }
        onClose?.();
        
        // Also emit socket event for real-time updates (optional, API already handles this)
        if (isConnected && emit) {
          emit(SOCKET_EVENTS.ADD_PARTICIPANTS, { roomId, participantIds });
        }
      } else if (result?.skipped && result.skipped.length > 0) {
        // All users were skipped (already participants)
        setError(`All selected users are already in the room`);
      } else {
        setError('No participants were added');
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.message || 'Failed to add participants';
      setError(errorMsg);
      console.error('Error adding participants:', err);
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add people to room" size="lg">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <input
            id="invite-search-input"
            name="searchQuery"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search users by name or email"
            className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            autoComplete="off"
          />
        </div>

        <div className="max-h-80 overflow-y-auto divide-y">
          {isSearching && (
            <div className="p-3 text-sm text-gray-500">Searching…</div>
          )}
          {!isSearching && results.length === 0 && query && (
            <div className="p-3 text-sm text-gray-500">No users found</div>
          )}
          {results.map((u) => {
            const disabled = existingIdsSet.has(u.id);
            const checked = selectedIds.has(u.id) || disabled;
            return (
              <label key={u.id} className="flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer">
                <input
                  id={`invite-user-${u.id}`}
                  name={`invite-user-${u.id}`}
                  type="checkbox"
                  disabled={disabled}
                  checked={checked}
                  onChange={() => toggleSelect(u.id)}
                  className="w-4 h-4"
                />
                <Avatar src={u.avatarUrl} name={u.username} size="sm" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{u.username}</p>
                  {u.email && <p className="text-xs text-gray-500 truncate">{u.email}</p>}
                </div>
                {disabled && (
                  <span className="ml-auto text-xs text-gray-400">Already in room</span>
                )}
              </label>
            );
          })}
        </div>

        {error && (
          <div className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-md">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={isAdding}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleAdd}
            disabled={!selectedIds.size || isAdding}
            isLoading={isAdding}
          >
            Add {selectedIds.size ? `(${selectedIds.size})` : ''}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default InviteParticipantsModal;


