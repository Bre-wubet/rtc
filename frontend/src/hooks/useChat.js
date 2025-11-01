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
import { shallow } from 'zustand/shallow';

// Empty array constant to prevent new array creation on each selector call
const EMPTY_ARRAY = [];

export const useChat = (roomId) => {
  // Use selector to get messages directly - use stable empty array reference
  const messages = useChatStore(
    (state) => state.messages[roomId] || EMPTY_ARRAY,
    shallow
  );
  
  // Get activeRoom only if needed (using selector to prevent unnecessary re-renders)
  const activeRoom = useChatStore((state) => state.activeRoom);
  
  // Access store functions without subscribing to store changes
  // Zustand actions are stable, so we can get them via getState()
  const getStoreActions = () => useChatStore.getState();
  
  const { socket, sendMessage, on, off } = useSocket();
  const { user } = useAuthStore();

  // Track previous roomId to prevent unnecessary updates
  const prevRoomIdRef = useRef(null);

  // Set active room when roomId changes (only if it actually changed)
  useEffect(() => {
    if (!roomId || prevRoomIdRef.current === roomId) return;
    
    prevRoomIdRef.current = roomId;
    const { setActiveRoom, markAsRead } = getStoreActions();
    
    // Only update if activeRoom is different
    const currentActiveRoom = useChatStore.getState().activeRoom;
    if (currentActiveRoom !== roomId) {
      setActiveRoom(roomId);
    }
    markAsRead(roomId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]); // Only depend on roomId

  // Track loaded rooms to prevent reloading
  const loadedRoomsRef = useRef(new Set());

  // Load room history on mount/room change (only once per room)
  useEffect(() => {
    if (!roomId) return;
    
    // Skip if already loaded
    if (loadedRoomsRef.current.has(roomId)) return;
    
    loadedRoomsRef.current.add(roomId);
    let isCancelled = false;
    
    const loadHistory = async () => {
      try {
        const history = await messageApi.getRoomMessages(roomId);
        if (!isCancelled && Array.isArray(history)) {
          const { addMessages } = getStoreActions();
          addMessages(roomId, history);
        }
      } catch (e) {
        // ignore for now
      }
    };
    
    loadHistory();
    return () => {
      isCancelled = true;
      // Note: We don't remove from loadedRoomsRef on cleanup to prevent reloading
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]); // Only depend on roomId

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
      // Use get() to get fresh state at the time of the event
      const currentState = useChatStore.getState();
      const existing = currentState.messages[roomId] || [];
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
        const { addMessages } = getStoreActions();
        addMessages(
          roomId,
          [...existing.slice(0, -1), message]
        );
        return;
      }

      console.log('[useChat] Adding message to store:', message);
      const { addMessage } = getStoreActions();
      addMessage(roomId, message);
    };

    console.log('[useChat] Registering MESSAGE_RECEIVED listener for room:', roomId);
    on(SOCKET_EVENTS.MESSAGE_RECEIVED, handleNewMessage);

    return () => {
      console.log('[useChat] Unregistering MESSAGE_RECEIVED listener for room:', roomId);
      off(SOCKET_EVENTS.MESSAGE_RECEIVED, handleNewMessage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, roomId]); // Store functions are stable, don't need to be in deps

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
        const { addMessage } = getStoreActions();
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
    [roomId, user, sendMessage] // addMessage is accessed via getStoreActions(), not needed in deps
  );

  // Get unread count for current room - use selector to prevent re-renders
  const unreadCount = useChatStore((state) => state.unreadCounts[roomId] || 0);

  // Memoize setActiveRoom function to avoid creating new reference on each render
  const setActiveRoomStable = useCallback((roomId) => {
    const { setActiveRoom } = getStoreActions();
    setActiveRoom(roomId);
  }, []);

  return {
    messages,
    unreadCount,
    activeRoom,
    sendMessage: handleSendMessage,
    setActiveRoom: setActiveRoomStable,
  };
};

export default useChat;

