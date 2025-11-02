/**
 * Room API
 * Handles room creation, joining, leaving
 */
import apiClient from './axios.js';

const unwrap = (res) => res?.data?.data ?? res?.data?.rooms ?? res?.data ?? null;

export const roomApi = {
  /**
   * Create a new room
   */
  createRoom: async (data) => {
    const response = await apiClient.post('/rooms', data);
    return unwrap(response);
  },

  /**
   * Get room by ID
   */
  getRoom: async (roomId) => {
    const response = await apiClient.get(`/rooms/${roomId}`);
    return unwrap(response);
  },

  /**
   * Get user's rooms
   */
  getMyRooms: async () => {
    const response = await apiClient.get('/rooms/my');
    return unwrap(response);
  },

  /**
   * Join a room
   */
  joinRoom: async (roomId) => {
    const response = await apiClient.post(`/rooms/${roomId}/join`);
    return unwrap(response);
  },

  /**
   * Leave a room
   */
  leaveRoom: async (roomId) => {
    const response = await apiClient.post(`/rooms/${roomId}/leave`);
    return unwrap(response);
  },

  /**
   * Delete a room
   */
  deleteRoom: async (roomId) => {
    const response = await apiClient.delete(`/rooms/${roomId}`);
    return unwrap(response);
  },

  /**
   * Bulk delete rooms
   */
  bulkDeleteRooms: async (roomIds) => {
    const response = await apiClient.post('/rooms/bulk-delete', { roomIds });
    return unwrap(response);
  },

  /**
   * Update room settings
   */
  updateRoom: async (roomId, data) => {
    const response = await apiClient.patch(`/rooms/${roomId}`, data);
    return unwrap(response);
  },

  /**
   * Get participants in a room
   */
  getParticipants: async (roomId) => {
    const response = await apiClient.get(`/rooms/${roomId}/participants`);
    return unwrap(response);
  },

  /**
   * Add participants to a room
   */
  addParticipants: async (roomId, participantIds) => {
    const response = await apiClient.post(`/rooms/${roomId}/participants`, { participantIds });
    return unwrap(response);
  },

  /**
   * Remove a participant from a room
   */
  removeParticipant: async (roomId, participantId) => {
    const response = await apiClient.delete(`/rooms/${roomId}/participants/${participantId}`);
    return unwrap(response);
  },

  /**
   * Update my participant media state
   */
  updateParticipantMedia: async (roomId, data) => {
    const response = await apiClient.patch(`/rooms/${roomId}/participant/media`, data);
    return unwrap(response);
  },

  /**
   * Mute/unmute a participant
   */
  muteParticipant: async (roomId, participantId, muted) => {
    const response = await apiClient.patch(`/rooms/${roomId}/participants/${participantId}/mute`, { muted });
    return unwrap(response);
  },

  /**
   * Enable/disable a participant's video
   */
  disableParticipantVideo: async (roomId, participantId, disabled) => {
    const response = await apiClient.patch(`/rooms/${roomId}/participants/${participantId}/video`, { disabled });
    return unwrap(response);
  },
};

export default roomApi;

