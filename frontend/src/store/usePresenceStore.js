/**
 * Presence Store (Zustand)
 * Manages user online/offline status
 */
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

const PRESENCE_STATUS = {
  ONLINE: 'ONLINE',
  OFFLINE: 'OFFLINE',
  AWAY: 'AWAY',
  BUSY: 'BUSY',
  IN_CALL: 'IN_CALL',
  IDLE: 'IDLE',
};

const usePresenceStore = create(
  persist(
    (set, get) => ({
      // State
      onlineUsers: [], // Array of user IDs
      userStatus: {}, // { [userId]: 'ONLINE' | 'OFFLINE' | 'AWAY' | 'BUSY' | 'IN_CALL' | 'IDLE' }
      myStatus: PRESENCE_STATUS.ONLINE, // Current user's status
      lastSeen: {}, // { [userId]: timestamp }
      statusMessage: {}, // { [userId]: custom status message }
      myStatusMessage: '', // Current user's custom status message
      PRESENCE_STATUS, // Export status constants

  // Actions
  /**
   * Set user online
   */
  setUserOnline: (userId) => {
    set((state) => ({
      onlineUsers: [...new Set([...state.onlineUsers, userId])],
      userStatus: { ...state.userStatus, [userId]: 'ONLINE' },
    }));
  },

  /**
   * Set user offline
   */
  setUserOffline: (userId) => {
    set((state) => ({
      onlineUsers: state.onlineUsers.filter((id) => id !== userId),
      userStatus: { ...state.userStatus, [userId]: 'OFFLINE' },
    }));
  },

  /**
   * Update user status
   */
  updateUserStatus: (userId, status) => {
    set((state) => ({
      userStatus: { ...state.userStatus, [userId]: status },
    }));
  },

  /**
   * Check if user is online
   */
  isUserOnline: (userId) => {
    return get().onlineUsers.includes(userId);
  },

  /**
   * Get user status
   */
  getUserStatus: (userId) => {
    return get().userStatus[userId] || 'OFFLINE';
  },

  /**
   * Set multiple users online
   */
  setOnlineUsers: (userIds) => {
    set((state) => {
      const status = {};
      userIds.forEach((userId) => {
        status[userId] = 'ONLINE';
      });
      
      return {
        onlineUsers: [...new Set([...userIds])],
        userStatus: { ...state.userStatus, ...status },
      };
    });
  },

  /**
   * Set my status
   */
  setMyStatus: (status) => {
    set({ myStatus: status });
    // Emit socket event to broadcast status
    // This will be handled by socket integration
  },

  /**
   * Set my status message
   */
  setMyStatusMessage: (message) => {
    set({ myStatusMessage: message });
  },

  /**
   * Set user status message
   */
  setUserStatusMessage: (userId, message) => {
    set((state) => ({
      statusMessage: { ...state.statusMessage, [userId]: message },
    }));
  },

  /**
   * Update last seen
   */
  updateLastSeen: (userId, timestamp = new Date().toISOString()) => {
    set((state) => ({
      lastSeen: { ...state.lastSeen, [userId]: timestamp },
    }));
  },

  /**
   * Get last seen
   */
  getLastSeen: (userId) => {
    return get().lastSeen[userId] || null;
  },

  /**
   * Get user status message
   */
  getUserStatusMessage: (userId) => {
    return get().statusMessage[userId] || '';
  },

  /**
   * Check if user is away or idle
   */
  isUserAway: (userId) => {
    const status = get().getUserStatus(userId);
    return status === PRESENCE_STATUS.AWAY || status === PRESENCE_STATUS.IDLE;
  },

  /**
   * Check if user is busy or in call
   */
  isUserBusy: (userId) => {
    const status = get().getUserStatus(userId);
    return status === PRESENCE_STATUS.BUSY || status === PRESENCE_STATUS.IN_CALL;
  },

  /**
   * Clear all presence data
   */
  clear: () => {
    set({
      onlineUsers: [],
      userStatus: {},
      lastSeen: {},
      statusMessage: {},
    });
  },
}),
{
  name: 'presence-storage',
  storage: createJSONStorage(() => localStorage),
  partialize: (state) => ({
    myStatus: state.myStatus,
    myStatusMessage: state.myStatusMessage,
  }),
}
)
);

export default usePresenceStore;
export { PRESENCE_STATUS };

