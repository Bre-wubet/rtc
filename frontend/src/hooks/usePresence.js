/**
 * usePresence Hook
 * Manages user presence (online/offline status)
 */
import { useEffect } from 'react';
import { usePresenceStore } from '../store/usePresenceStore.js';
import { useSocket } from './useSocket.js';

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
      const { userId, isOnline, status } = data;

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
    };

    on('presence_updated', handlePresenceUpdated);

    return () => {
      off('presence_updated', handlePresenceUpdated);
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

