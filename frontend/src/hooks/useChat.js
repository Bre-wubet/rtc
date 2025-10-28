/**
 * useChat Hook
 * Manages chat functionality
 */
import { useCallback, useEffect } from 'react';
import { useChatStore } from '../store/useChatStore.js';
import { useSocket } from './useSocket.js';

export const useChat = (roomId) => {
  const {
    activeRoom,
    addMessage,
    setActiveRoom,
    getRoomMessages,
    getUnreadCount,
    markAsRead,
    setTypingUsers,
  } = useChatStore();
  const { sendMessage, on, off } = useSocket();

  // Set active room when roomId changes
  useEffect(() => {
    if (roomId) {
      setActiveRoom(roomId);
      markAsRead(roomId);
    }
  }, [roomId, setActiveRoom, markAsRead]);

  // Listen for new messages
  useEffect(() => {
    const handleNewMessage = (data) => {
      const { message } = data;
      if (message.roomId === roomId) {
        addMessage(roomId, message);
      }
    };

    on('message_received', handleNewMessage);

    return () => {
      off('message_received', handleNewMessage);
    };
  }, [roomId, on, off, addMessage]);

  // Send message
  const handleSendMessage = useCallback(
    (content, type = 'TEXT') => {
      if (roomId && content) {
        sendMessage(roomId, content, type);
      }
    },
    [roomId, sendMessage]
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

