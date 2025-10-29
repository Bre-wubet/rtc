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
    // If socket already exists and is connected, return it
    if (socket && socket.connected) {
      return socket;
    }

    // If socket exists but is not connected, disconnect it first
    if (socket && !socket.connected) {
      try {
        socket.disconnect();
        socket.removeAllListeners(); // Clean up all listeners
      } catch (error) {
        console.error('Error cleaning up existing socket:', error);
      }
      socket = null;
    }

    // Prefer socketToken if available
    const authToken = sessionStorage.getItem('socketToken') || token;

    if (!authToken) {
      console.error('No auth token provided for socket connection');
      return null;
    }

    // Try polling first as it's more reliable across different environments
    socket = io(API_CONFIG.BASE_URL, {
      auth: { token: authToken },
      transports: ['polling', 'websocket'], // Try polling first, then websocket
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      forceNew: true,
    });

    socket.on('connect', async () => {
      try {
        set({ isConnected: true, error: null });
        console.log('Socket connected:', socket?.id || 'unknown');
      } catch (error) {
        console.error('Error in socket connect handler:', error);
      }
    });

    socket.on('disconnect', async (reason) => {
      try {
        set({ isConnected: false });
        console.log('Socket disconnected:', reason);
      } catch (error) {
        console.error('Error in socket disconnect handler:', error);
      }
    });

    socket.on('connect_error', (error) => {
      try {
        const errorMessage = error?.message || 'Connection failed';
        set({ error: errorMessage, isConnected: false });
        console.error('Socket connection error:', error);
        
        // Check if WebSocket transport failed, try polling fallback
        if (error.message?.includes('websocket') || error.message?.includes('WebSocket')) {
          console.log('WebSocket failed, attempting polling fallback...');
          // Force polling transport
          socket.disconnect();
          socket = io(API_CONFIG.BASE_URL, {
            auth: { token: sessionStorage.getItem('socketToken') || token },
            transports: ['polling'],
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 1000,
          });
        }
      } catch (err) {
        console.error('Error in socket connect_error handler:', err);
      }
    });

    socket.on('authenticated', (data) => {
      try {
        if (data?.userId) {
          set({ userId: data.userId });
        }
      } catch (error) {
        console.error('Error in socket authenticated handler:', error);
      }
    });

    set({ socket });
    return socket;
  };

  const disconnect = () => {
    if (socket && socket.connected) {
      try {
        socket.disconnect();
      } catch (error) {
        console.error('Error disconnecting socket:', error);
      }
      socket = null;
      set({ socket: null, isConnected: false });
    }
  };

  const emit = (event, data) => {
    if (socket && socket.connected) {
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
    if (socket && socket.connected) {
      socket.on(event, callback);
    }
  };

  const off = (event, callback) => {
    if (socket && socket.connected) {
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

