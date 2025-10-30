/**
 * Authentication API
 * Handles login, register, profile management
 */
import apiClient from './axios.js';

export const authApi = {
  /**
   * Register a new user
   */
  register: async (data) => {
    const response = await apiClient.post('/auth/register', data);
    return response.data?.data;
  },

  /**
   * Login user
   */
  login: async (credentials) => {
    const response = await apiClient.post('/auth/login', credentials);
    return response.data?.data;
  },

  /**
   * Get current user
   */
  getMe: async () => {
    const response = await apiClient.get('/auth/me');
    return response.data?.data;
  },

  /**
   * Update user profile
   */
  updateProfile: async (updates) => {
    const response = await apiClient.patch('/auth/profile', updates);
    return response.data?.data;
  },

  /**
   * Change password
   */
  changePassword: async (data) => {
    const response = await apiClient.patch('/auth/change-password', data);
    return response.data?.data;
  },

  /**
   * Search users
   */
  searchUsers: async (query, limit = 20) => {
    const response = await apiClient.get('/auth/search', {
      params: { q: query, limit },
    });
    return response.data?.data;
  },

  /**
   * Get online contacts
   */
  getOnlineContacts: async () => {
    const response = await apiClient.get('/auth/contacts');
    return response.data?.data;
  },

  /**
   * Logout user
   */
  logout: async () => {
    try {
      const response = await apiClient.post('/auth/logout');
      return response.data?.data;
    } catch (e) {
      // Non-fatal; socket disconnect will also mark offline
      return null;
    }
  },
};

export default authApi;

