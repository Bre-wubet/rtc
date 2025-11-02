/**
 * useChat Hook
 * Manages chat functionality
 */
import { useCallback, useEffect, useRef } from 'react';
import useChatStore from '../store/useChatStore.js';
import { useSocket } from './useSocket.js';
import useSocketStore from '../store/useSocketStore.js';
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

  // Track listener registration to prevent duplicates
  const listenerRegisteredRef = useRef(false);
  const currentRoomIdRef = useRef(null);
  const handlerRef = useRef(null);

  // Get socket connected state from store for stable dependency
  const isSocketConnected = useSocketStore((state) => state.isConnected);
  
  // Listen for new messages - only register once per roomId/socket combination
  useEffect(() => {
    if (!socket || !isSocketConnected || !roomId) return; // attach only when socket is ready and roomId is set
    
    // If listener already registered for this room, skip
    if (listenerRegisteredRef.current && currentRoomIdRef.current === roomId) {
      return;
    }

    // Clean up previous listener if roomId changed
    if (handlerRef.current && currentRoomIdRef.current !== roomId) {
      off(SOCKET_EVENTS.MESSAGE_RECEIVED, handlerRef.current);
      listenerRegisteredRef.current = false;
      handlerRef.current = null;
    }

    const handleNewMessage = (data) => {
      const { message } = data;
      
      // Validate message structure
      if (!message) {
        console.warn('[useChat] Received MESSAGE_RECEIVED event without message:', data);
        return;
      }

      // Ensure message has roomId - check both message.roomId and data.roomId
      const messageRoomId = message.roomId || data.roomId;
      if (!messageRoomId) {
        console.warn('[useChat] Message missing roomId:', message);
        return;
      }

      // Only process messages for the current room
      if (messageRoomId !== roomId) {
        console.debug('[useChat] Ignoring message for different room:', messageRoomId, 'current:', roomId);
        return;
      }

      // Ensure message has required fields
      if (!message.content && message.type !== 'SYSTEM') {
        console.warn('[useChat] Message missing content:', message);
        return;
      }

      // Normalize message sentAt date
      if (message.sentAt && typeof message.sentAt === 'string') {
        message.sentAt = message.sentAt;
      } else if (message.createdAt) {
        message.sentAt = message.createdAt;
      } else {
        message.sentAt = new Date().toISOString();
      }

      // Ensure roomId is set on message object
      if (!message.roomId) {
        message.roomId = roomId;
      }

      // Normalize sender information
      if (!message.sender && (message.senderId || data.from)) {
        message.sender = {
          id: message.senderId || data.from,
          username: data.username || message.sender?.username,
          avatarUrl: message.sender?.avatarUrl,
        };
      }

      // Ensure senderId is set
      if (!message.senderId && message.sender?.id) {
        message.senderId = message.sender.id;
      }

      // Deduplicate against latest optimistic message
      // Use get() to get fresh state at the time of the event
      const currentState = useChatStore.getState();
      const existing = currentState.messages[roomId] || [];
      const last = existing[existing.length - 1];
      
      // Check for duplicate (same sender, content, and within 2s window)
      const isDuplicate = last &&
        last.senderId === message.senderId &&
        last.content === message.content &&
        (() => {
          try {
            const lastTime = last.sentAt ? new Date(last.sentAt).getTime() : 0;
            const msgTime = message.sentAt ? new Date(message.sentAt).getTime() : 0;
            return Math.abs(msgTime - lastTime) < 2000;
          } catch (e) {
            return false;
          }
        })();

      if (isDuplicate) {
        // Replace last optimistic with server message (use server message ID)
        const { addMessages } = getStoreActions();
        addMessages(
          roomId,
          [...existing.slice(0, -1), message]
        );
        console.log('[useChat] Replaced optimistic message with server message:', message.id);
        return;
      }

      // Check if message already exists (prevent duplicates from socket room + personal room)
      const messageExists = existing.some(m => m.id === message.id);
      if (messageExists) {
        console.debug('[useChat] Message already exists, skipping:', message.id);
        return;
      }

      // Add message to store
      const { addMessage } = getStoreActions();
      addMessage(roomId, message);
      console.log('[useChat] Added message to store:', {
        roomId,
        messageId: message.id,
        content: message.content?.substring(0, 50),
        sender: message.sender?.username,
      });
    };

    // Store handler reference for cleanup
    handlerRef.current = handleNewMessage;
    currentRoomIdRef.current = roomId;
    
    // Register listener only once
    on(SOCKET_EVENTS.MESSAGE_RECEIVED, handleNewMessage);
    listenerRegisteredRef.current = true;

    return () => {
      if (handlerRef.current && currentRoomIdRef.current === roomId) {
        off(SOCKET_EVENTS.MESSAGE_RECEIVED, handlerRef.current);
        listenerRegisteredRef.current = false;
        handlerRef.current = null;
        currentRoomIdRef.current = null;
      }
    };
    // Only re-run if socket connection status or roomId actually changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSocketConnected, roomId]); // Use stable isSocketConnected from store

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

