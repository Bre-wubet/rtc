/**
 * useSocket Hook
 * Manages Socket.IO connection and events
 */
import { useEffect, useCallback } from 'react';
import { useSocketStore } from '../store/useSocketStore.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { usePresenceStore } from '../store/usePresenceStore.js';
import { useChatStore } from '../store/useChatStore.js';
import { SOCKET_EVENTS } from '../utils/constants.js';

export const useSocket = () => {
  const {
    socket,
    isConnected,
    error,
    connect,
    disconnect,
    emit,
    on,
    off,
  } = useSocketStore();
  const { token, user } = useAuthStore();
  const { setUserOnline, setUserOffline } = usePresenceStore();
  const { addMessage } = useChatStore();

  // Connect socket when user is authenticated
  useEffect(() => {
    if (token && user && !isConnected) {
      connect(token);
    }

    return () => {
      if (isConnected) {
        disconnect();
      }
    };
  }, [token, user, isConnected, connect, disconnect]);

  // Listen for presence updates
  useEffect(() => {
    if (!socket) return;

    const handleUserJoined = (data) => {
      setUserOnline(data.userId);
    };

    const handleUserLeft = (data) => {
      setUserOffline(data.userId);
    };

    on(SOCKET_EVENTS.USER_JOINED, handleUserJoined);
    on(SOCKET_EVENTS.USER_LEFT, handleUserLeft);

    return () => {
      off(SOCKET_EVENTS.USER_JOINED, handleUserJoined);
      off(SOCKET_EVENTS.USER_LEFT, handleUserLeft);
    };
  }, [socket, on, off, setUserOnline, setUserOffline]);

  // Listen for messages
  useEffect(() => {
    if (!socket) return;

    const handleMessageReceived = (data) => {
      const { message } = data;
      addMessage(message.roomId, message);
    };

    on(SOCKET_EVENTS.MESSAGE_RECEIVED, handleMessageReceived);

    return () => {
      off(SOCKET_EVENTS.MESSAGE_RECEIVED, handleMessageReceived);
    };
  }, [socket, on, off, addMessage]);

  // Emit message helper
  const sendMessage = useCallback(
    (roomId, content, type = 'TEXT') => {
      emit(SOCKET_EVENTS.SEND_MESSAGE, { roomId, content, type });
    },
    [emit]
  );

  // Join room helper
  const joinRoom = useCallback(
    (roomId) => {
      emit(SOCKET_EVENTS.JOIN_ROOM, { roomId });
    },
    [emit]
  );

  // Leave room helper
  const leaveRoom = useCallback(
    (roomId) => {
      emit(SOCKET_EVENTS.LEAVE_ROOM, { roomId });
    },
    [emit]
  );

  return {
    socket,
    isConnected,
    error,
    sendMessage,
    joinRoom,
    leaveRoom,
    emit,
    on,
    off,
  };
};

export default useSocket;

