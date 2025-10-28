/**
 * Presence Store (Zustand)
 * Manages user online/offline status
 */
import { create } from 'zustand';

const usePresenceStore = create((set, get) => ({
  // State
  onlineUsers: [], // Array of user IDs
  userStatus: {}, // { [userId]: 'ONLINE' | 'OFFLINE' | 'AWAY' | 'BUSY' }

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
   * Clear all presence data
   */
  clear: () => {
    set({
      onlineUsers: [],
      userStatus: {},
    });
  },
}));

export default usePresenceStore;

