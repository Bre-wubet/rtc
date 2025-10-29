/**
 * usePresence Hook
 * Manages user presence (online/offline status)
 */
import { useEffect } from 'react';
import usePresenceStore from '../store/usePresenceStore.js';
import { useSocket } from './useSocket.js';
import { SOCKET_EVENTS } from '../utils/constants.js';

export const usePresence = () => {
  const {
    onlineUsers,
    userStatus,
    isUserOnline,
    getUserStatus,
    setUserOnline,
    setUserOffline,
    updateUserStatus,
  } = usePresenceStore();
  const { on, off } = useSocket();

  // Listen for presence updates
  useEffect(() => {
    const handlePresenceUpdated = (data) => {
      const { userId, isOnline, status, lastSeen, statusMessage } = data || {};

      if (isOnline !== undefined) {
        if (isOnline) {
          setUserOnline(userId);
        } else {
          setUserOffline(userId);
        }
      }

      if (status) {
        updateUserStatus(userId, status);
      }

      if (lastSeen) {
        // optional: update last seen if provided
        usePresenceStore.getState().updateLastSeen(userId, lastSeen);
      }

      if (statusMessage) {
        usePresenceStore.getState().setUserStatusMessage(userId, statusMessage);
      }
    };

    on(SOCKET_EVENTS.PRESENCE_UPDATED, handlePresenceUpdated);

    return () => {
      off(SOCKET_EVENTS.PRESENCE_UPDATED, handlePresenceUpdated);
    };
  }, [on, off, setUserOnline, setUserOffline, updateUserStatus]);

  return {
    onlineUsers,
    userStatus,
    isUserOnline,
    getUserStatus,
  };
};

export default usePresence;

