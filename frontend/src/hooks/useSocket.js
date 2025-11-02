/**
 * useSocket Hook
 * Manages Socket.IO connection and events
 */
import { useEffect, useCallback } from 'react';
import useSocketStore from '../store/useSocketStore.js';
import useAuthStore from '../store/useAuthStore.js';
import usePresenceStore from '../store/usePresenceStore.js';
import useChatStore from '../store/useChatStore.js';
import useNotificationStore from '../store/useNotificationStore.js';
import { SOCKET_EVENTS } from '../utils/constants.js';
import useCallStore from '../store/useCallStore.js';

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
  const { notifyNewMessage, notifyRoomInvitation } = useNotificationStore();
  const { setIncomingCall, clearIncomingCall, setCurrentCall, setError } = useCallStore();

  // Connect socket when user is authenticated
  useEffect(() => {
    if (token && user && !isConnected) {
      connect(token);
    }

    // Only disconnect when component unmounts or user logs out
    // Don't disconnect on navigation or state changes
    return () => {
      // Don't auto-disconnect - let it persist across navigation
      // disconnect();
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

  // Global message notifications (do NOT add to store to avoid duplicates).
  useEffect(() => {
    if (!socket) return;

    const handleMessageNotify = (data) => {
      const { message } = data || {};
      if (!message) return;
      // Fire a lightweight notification; room-local state is handled in useChat
      notifyNewMessage(message.sender || { username: 'Unknown' }, message, message.roomId);
    };

    on(SOCKET_EVENTS.MESSAGE_RECEIVED, handleMessageNotify);
    return () => {
      off(SOCKET_EVENTS.MESSAGE_RECEIVED, handleMessageNotify);
    };
  }, [socket, on, off, notifyNewMessage]);

  // Listen for room invitations
  useEffect(() => {
    if (!socket) return;

    const handleRoomInvitation = (data) => {
      const { room, invitedBy } = data || {};
      if (!room || !invitedBy) return;
      
      // Show notification for room invitation
      notifyRoomInvitation(room, invitedBy);
    };

    on(SOCKET_EVENTS.ROOM_INVITATION, handleRoomInvitation);
    return () => {
      off(SOCKET_EVENTS.ROOM_INVITATION, handleRoomInvitation);
    };
  }, [socket, on, off, notifyRoomInvitation]);

  // Listen for call events
  useEffect(() => {
    if (!socket) return;

    const handleIncomingCall = (data) => {
      setIncomingCall(data);
    };

    const handleCallStarted = ({ call }) => {
      setCurrentCall(call);
    };

    const handleCallEnded = ({ call }) => {
      setCurrentCall(null);
      clearIncomingCall();
    };

    const handleCallAccepted = ({ call }) => {
      // Update current call if provided, otherwise keep existing
      if (call) {
        setCurrentCall(call);
      }
      clearIncomingCall();
    };

    const handleCallRejected = () => {
      clearIncomingCall();
    };

    const handleCallError = ({ message }) => {
      setError(message);
    };

    on(SOCKET_EVENTS.INCOMING_CALL, handleIncomingCall);
    on(SOCKET_EVENTS.CALL_STARTED, handleCallStarted);
    on(SOCKET_EVENTS.CALL_ENDED, handleCallEnded);
    on(SOCKET_EVENTS.CALL_ACCEPTED, handleCallAccepted);
    on(SOCKET_EVENTS.CALL_REJECTED, handleCallRejected);
    on(SOCKET_EVENTS.CALL_ERROR, handleCallError);

    return () => {
      off(SOCKET_EVENTS.INCOMING_CALL, handleIncomingCall);
      off(SOCKET_EVENTS.CALL_STARTED, handleCallStarted);
      off(SOCKET_EVENTS.CALL_ENDED, handleCallEnded);
      off(SOCKET_EVENTS.CALL_ACCEPTED, handleCallAccepted);
      off(SOCKET_EVENTS.CALL_REJECTED, handleCallRejected);
      off(SOCKET_EVENTS.CALL_ERROR, handleCallError);
    };
  }, [socket, on, off, setIncomingCall, setCurrentCall, clearIncomingCall, setError]);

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

