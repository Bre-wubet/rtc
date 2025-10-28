/**
 * Socket Store (Zustand)
 * Manages Socket.IO connection state
 */
import { create } from 'zustand';
import { io } from 'socket.io-client';
import { API_CONFIG, SOCKET_EVENTS } from '../utils/constants.js';

const useSocketStore = create((set, get) => {
  let socket = null;

  const connect = (token) => {
    if (socket?.connected) {
      return socket;
    }

    // Prefer socketToken if available
    const authToken = sessionStorage.getItem('socketToken') || token;

    socket = io(API_CONFIG.BASE_URL, {
      auth: { token: authToken },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socket.on('connect', async () => {
      set({ isConnected: true, error: null });
      console.log('Socket connected:', socket.id);
    });

    socket.on('disconnect', async (reason) => {
      set({ isConnected: false });
      console.log('Socket disconnected:', reason);
    });

    socket.on('connect_error', (error) => {
      set({ error: error.message, isConnected: false });
      console.error('Socket connection error:', error);
    });

    socket.on('authenticated', (data) => {
      set({ userId: data.userId });
    });

    set({ socket });
    return socket;
  };

  const disconnect = () => {
    if (socket) {
      socket.disconnect();
      socket = null;
      set({ socket: null, isConnected: false });
    }
  };

  const emit = (event, data) => {
    if (socket?.connected) {
      socket.emit(event, data);
    }
  };

  const joinRoom = (roomId) => {
    if (!roomId) return;
    emit(SOCKET_EVENTS.JOIN_ROOM, { roomId });
  };

  const leaveRoom = (roomId) => {
    if (!roomId) return;
    emit(SOCKET_EVENTS.LEAVE_ROOM, { roomId });
  };

  const on = (event, callback) => {
    if (socket) {
      socket.on(event, callback);
    }
  };

  const off = (event, callback) => {
    if (socket) {
      socket.off(event, callback);
    }
  };

  return {
    // State
    socket: null,
    isConnected: false,
    error: null,
    userId: null,

    // Actions
    connect,
    disconnect,
    emit,
    on,
    off,
    joinRoom,
    leaveRoom,
  };
});

export default useSocketStore;

