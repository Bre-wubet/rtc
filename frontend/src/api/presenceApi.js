/**
 * Presence API
 * Handles user online/offline status
 */
import apiClient from './axios.js';

export const presenceApi = {
  /**
   * Update user presence
   */
  updatePresence: async (isOnline) => {
    const response = await apiClient.patch('/presence', { isOnline });
    return response.data?.data;
  },

  /**
   * Get user presence
   */
  getUserPresence: async (userId) => {
    const response = await apiClient.get(`/presence/${userId}`);
    return response.data?.data;
  },

  /**
   * Get online users
   */
  getOnlineUsers: async () => {
    const response = await apiClient.get('/presence/online');
    return response.data?.data;
  },
};

export default presenceApi;

