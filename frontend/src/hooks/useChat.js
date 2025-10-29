/**
 * useChat Hook
 * Manages chat functionality
 */
import { useCallback, useEffect, useRef } from 'react';
import useChatStore from '../store/useChatStore.js';
import { useSocket } from './useSocket.js';
import { SOCKET_EVENTS } from '../utils/constants.js';
import messageApi from '../api/messageApi.js';
import useAuthStore from '../store/useAuthStore.js';

export const useChat = (roomId) => {
  const {
    activeRoom,
    addMessage,
    addMessages,
    setActiveRoom,
    getRoomMessages,
    getUnreadCount,
    markAsRead,
    setTypingUsers,
  } = useChatStore();
  const { socket, sendMessage, on, off } = useSocket();
  const { user } = useAuthStore();

  // Set active room when roomId changes
  useEffect(() => {
    if (roomId) {
      setActiveRoom(roomId);
      markAsRead(roomId);
    }
  }, [roomId, setActiveRoom, markAsRead]);

  // Load room history on mount/room change
  useEffect(() => {
    if (!roomId) return;
    let isCancelled = false;
    const loadHistory = async () => {
      try {
        const history = await messageApi.getRoomMessages(roomId);
        if (!isCancelled && Array.isArray(history)) {
          addMessages(roomId, history);
        }
      } catch (e) {
        // ignore for now
      }
    };
    loadHistory();
    return () => {
      isCancelled = true;
    };
  }, [roomId, addMessages]);

  // Listen for new messages
  useEffect(() => {
    if (!socket) return; // attach only when socket is ready
    const handleNewMessage = (data) => {
      console.log('[useChat] MESSAGE_RECEIVED event:', data);
      const { message } = data;
      if (!message || message.roomId !== roomId) {
        console.log('[useChat] Message filtered - message:', !!message, 'roomId match:', message?.roomId === roomId);
        return;
      }
      console.log('[useChat] Processing message for room:', roomId, message);

      // Normalize message sentAt date
      if (message.sentAt && typeof message.sentAt === 'string') {
        message.sentAt = message.sentAt;
      } else if (message.createdAt) {
        message.sentAt = message.createdAt;
      }

      // Deduplicate against latest optimistic message
      const existing = getRoomMessages(roomId);
      const last = existing[existing.length - 1];
      if (
        last &&
        last.senderId === message.senderId &&
        last.content === message.content &&
        // within 2s window
        (() => {
          try {
            const lastTime = last.sentAt ? new Date(last.sentAt).getTime() : 0;
            const msgTime = message.sentAt ? new Date(message.sentAt).getTime() : 0;
            return Math.abs(msgTime - lastTime) < 2000;
          } catch (e) {
            return false;
          }
        })()
      ) {
        // Replace last optimistic with server message
        addMessages(
          roomId,
          [...existing.slice(0, -1), message]
        );
        return;
      }

      console.log('[useChat] Adding message to store:', message);
      addMessage(roomId, message);
    };

    console.log('[useChat] Registering MESSAGE_RECEIVED listener for room:', roomId);
    on(SOCKET_EVENTS.MESSAGE_RECEIVED, handleNewMessage);

    return () => {
      console.log('[useChat] Unregistering MESSAGE_RECEIVED listener for room:', roomId);
      off(SOCKET_EVENTS.MESSAGE_RECEIVED, handleNewMessage);
    };
  }, [socket, roomId, on, off, addMessage, addMessages, getRoomMessages]);

  // Track last sent message to prevent duplicates
  const lastSentRef = useRef({ content: '', timestamp: 0 });

  // Send message
  const handleSendMessage = useCallback(
    (content, type = 'TEXT') => {
      if (roomId && content) {
        const now = Date.now();
        const lastSent = lastSentRef.current;
        
        // Prevent duplicate sends within 1 second
        if (lastSent.content === content && (now - lastSent.timestamp) < 1000) {
          console.warn('Duplicate message prevented:', content);
          return;
        }

        // Update last sent
        lastSentRef.current = { content, timestamp: now };

        // Optimistic update
        const tempId = `local-${now}`;
        addMessage(roomId, {
          id: tempId,
          roomId,
          content,
          type,
          sentAt: new Date().toISOString(),
          senderId: user?.id,
          sender: user ? { id: user.id, username: user.username, avatarUrl: user.avatarUrl } : undefined,
        });

        // Emit to server
        sendMessage(roomId, content, type);
      }
    },
    [roomId, user, addMessage, sendMessage]
  );

  // Get messages for current room
  const messages = getRoomMessages(roomId);

  // Get unread count for current room
  const unreadCount = getUnreadCount(roomId);

  return {
    messages,
    unreadCount,
    activeRoom,
    sendMessage: handleSendMessage,
    setActiveRoom,
  };
};

export default useChat;

