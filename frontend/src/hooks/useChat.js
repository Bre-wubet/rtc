/**
 * useChat Hook
 * Manages chat functionality
 */
import { useCallback, useEffect } from 'react';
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
  const { sendMessage, on, off } = useSocket();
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
    const handleNewMessage = (data) => {
      const { message } = data;
      if (message.roomId !== roomId) return;

      // Deduplicate against latest optimistic message
      const existing = getRoomMessages(roomId);
      const last = existing[existing.length - 1];
      if (
        last &&
        last.senderId === message.senderId &&
        last.content === message.content &&
        // within 2s window
        Math.abs(new Date(message.sentAt) - new Date(last.sentAt)) < 2000
      ) {
        // Replace last optimistic with server message
        addMessages(
          roomId,
          [...existing.slice(0, -1), message]
        );
        return;
      }

      addMessage(roomId, message);
    };

    on(SOCKET_EVENTS.MESSAGE_RECEIVED, handleNewMessage);

    return () => {
      off(SOCKET_EVENTS.MESSAGE_RECEIVED, handleNewMessage);
    };
  }, [roomId, on, off, addMessage]);

  // Send message
  const handleSendMessage = useCallback(
    (content, type = 'TEXT') => {
      if (roomId && content) {
        // Optimistic update
        const tempId = `local-${Date.now()}`;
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

