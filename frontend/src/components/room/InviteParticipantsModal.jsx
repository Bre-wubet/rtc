/**
 * InviteParticipantsModal
 * Modal to search and add users to a room
 */
import { useEffect, useMemo, useState } from 'react';
import Modal from '../shared/Modal.jsx';
import Avatar from '../shared/Avatar.jsx';
import { authApi } from '../../api/authApi.js';
import useSocketStore from '../../store/useSocketStore.js';
import { SOCKET_EVENTS } from '../../utils/constants.js';

const InviteParticipantsModal = ({ isOpen, onClose, roomId, existingParticipantIds = [] }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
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

  useEffect(() => {
    if (!isOpen || !isConnected) return;
    const handleSuccess = (data) => {
      if (data?.roomId !== roomId) return;
      onClose?.();
    };
    on(SOCKET_EVENTS.PARTICIPANTS_ADDED_SUCCESS, handleSuccess);
    return () => off(SOCKET_EVENTS.PARTICIPANTS_ADDED_SUCCESS, handleSuccess);
  }, [isOpen, isConnected, roomId, on, off, onClose]);

  const toggleSelect = (userId) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  const handleAdd = () => {
    const participantIds = Array.from(selectedIds).filter((id) => !existingIdsSet.has(id));
    if (!participantIds.length) return onClose?.();
    if (!isConnected || !emit) return;
    emit(SOCKET_EVENTS.ADD_PARTICIPANTS, { roomId, participantIds });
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

        <div className="flex items-center justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-3 py-2 text-sm border rounded-md hover:bg-gray-50">Cancel</button>
          <button
            onClick={handleAdd}
            className="px-3 py-2 text-sm rounded-md bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
            disabled={!selectedIds.size}
          >
            Add {selectedIds.size ? `(${selectedIds.size})` : ''}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default InviteParticipantsModal;


