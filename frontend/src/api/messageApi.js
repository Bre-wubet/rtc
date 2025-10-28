/**
 * Message API
 * Handles message sending and retrieval
 */
import apiClient from './axios.js';

export const messageApi = {
  /**
   * Send a message
   */
  sendMessage: async (data) => {
    const response = await apiClient.post('/messages', data);
    return response.data?.data;
  },

  /**
   * Get messages for a room
   */
  getRoomMessages: async (roomId, options = {}) => {
    const response = await apiClient.get(`/messages/room/${roomId}`, {
      params: options,
    });
    return response.data?.data;
  },

  /**
   * Mark message as read
   */
  markMessageAsRead: async (messageId) => {
    const response = await apiClient.patch(`/messages/${messageId}/read`);
    return response.data?.data;
  },

  /**
   * Delete a message
   */
  deleteMessage: async (messageId) => {
    const response = await apiClient.delete(`/messages/${messageId}`);
    return response.data?.data;
  },

  /**
   * Upload media for a message
   */
  uploadMedia: async (formData) => {
    const response = await apiClient.post('/messages/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data?.data;
  },
};

export default messageApi;

