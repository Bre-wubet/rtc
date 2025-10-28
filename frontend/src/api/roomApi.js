/**
 * Room API
 * Handles room creation, joining, leaving
 */
import apiClient from './axios.js';

export const roomApi = {
  /**
   * Create a new room
   */
  createRoom: async (data) => {
    const response = await apiClient.post('/rooms', data);
    return response.data;
  },

  /**
   * Get room by ID
   */
  getRoom: async (roomId) => {
    const response = await apiClient.get(`/rooms/${roomId}`);
    return response.data;
  },

  /**
   * Get user's rooms
   */
  getMyRooms: async () => {
    const response = await apiClient.get('/rooms/my');
    return response.data;
  },

  /**
   * Join a room
   */
  joinRoom: async (roomId) => {
    const response = await apiClient.post(`/rooms/${roomId}/join`);
    return response.data;
  },

  /**
   * Leave a room
   */
  leaveRoom: async (roomId) => {
    const response = await apiClient.post(`/rooms/${roomId}/leave`);
    return response.data;
  },

  /**
   * Delete a room
   */
  deleteRoom: async (roomId) => {
    const response = await apiClient.delete(`/rooms/${roomId}`);
    return response.data;
  },
};

export default roomApi;

