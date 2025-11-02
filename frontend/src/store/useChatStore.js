/**
 * Chat Store (Zustand)
 * Manages chat messages and active chat
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

const useChatStore = create(
  persist(
    (set, get) => ({
      // State
      activeRoom: null,
      messages: {}, // { [roomId]: [messages] }
      typingUsers: {}, // { [roomId]: [userId] }
      unreadCounts: {}, // { [roomId]: count }
      readReceipts: {}, // { [messageId]: [userId] }
      lastReadMessageId: {}, // { [roomId]: messageId }

      // Actions
      /**
       * Set active room
       */
      setActiveRoom: (roomId) => {
        set({ activeRoom: roomId });
        // Clear unread count for this room
        set((state) => ({
          unreadCounts: { ...state.unreadCounts, [roomId]: 0 },
        }));
      },

      /**
       * Add message
       */
      addMessage: (roomId, message) => {
        if (!roomId || !message) {
          console.warn('[useChatStore] Cannot add message: missing roomId or message', { roomId, message });
          return;
        }

        console.log('[useChatStore] Adding message - roomId:', roomId, 'message:', message);
        set((state) => {
          const roomMessages = state.messages[roomId] || [];
          
          // Check for duplicate by message ID
          const isDuplicate = roomMessages.some(m => m.id === message.id);
          if (isDuplicate) {
            console.debug('[useChatStore] Message already exists, skipping:', message.id);
            return state;
          }
          
          const updated = {
            messages: {
              ...state.messages,
              [roomId]: [...roomMessages, message],
            },
          };
          console.log('[useChatStore] Updated messages for room:', roomId, 'count:', updated.messages[roomId]?.length);
          return updated;
        });

        // Increase unread count if not in this room
        if (get().activeRoom !== roomId) {
          set((state) => ({
            unreadCounts: {
              ...state.unreadCounts,
              [roomId]: (state.unreadCounts[roomId] || 0) + 1,
            },
          }));
        }
      },

      /**
       * Add multiple messages
       */
      addMessages: (roomId, messages) => {
        set((state) => ({
          messages: {
            ...state.messages,
            [roomId]: messages,
          },
        }));
      },

      /**
       * Update message
       */
      updateMessage: (roomId, messageId, updates) => {
        set((state) => {
          const roomMessages = state.messages[roomId] || [];
          return {
            messages: {
              ...state.messages,
              [roomId]: roomMessages.map((msg) =>
                msg.id === messageId ? { ...msg, ...updates } : msg
              ),
            },
          };
        });
      },

      /**
       * Remove message
       */
      removeMessage: (roomId, messageId) => {
        set((state) => {
          const roomMessages = state.messages[roomId] || [];
          return {
            messages: {
              ...state.messages,
              [roomId]: roomMessages.filter((msg) => msg.id !== messageId),
            },
          };
        });
      },

  /**
   * Set typing users
   */
  setTypingUsers: (roomId, users) => {
    set((state) => ({
      typingUsers: { ...state.typingUsers, [roomId]: users },
    }));
  },

  /**
   * Add typing user
   */
  addTypingUser: (roomId, userId) => {
    set((state) => {
      const currentTyping = state.typingUsers[roomId] || [];
      if (!currentTyping.includes(userId)) {
        return {
          typingUsers: {
            ...state.typingUsers,
            [roomId]: [...currentTyping, userId],
          },
        };
      }
      return state;
    });
  },

  /**
   * Remove typing user
   */
  removeTypingUser: (roomId, userId) => {
    set((state) => {
      const currentTyping = state.typingUsers[roomId] || [];
      return {
        typingUsers: {
          ...state.typingUsers,
          [roomId]: currentTyping.filter((id) => id !== userId),
        },
      };
    });
  },

  /**
   * Get typing users for room
   */
  getTypingUsers: (roomId) => {
    return get().typingUsers[roomId] || [];
  },

  /**
   * Mark message as read
   */
  markMessageAsRead: (messageId, userId) => {
    set((state) => {
      const currentReaders = state.readReceipts[messageId] || [];
      if (!currentReaders.includes(userId)) {
        return {
          readReceipts: {
            ...state.readReceipts,
            [messageId]: [...currentReaders, userId],
          },
        };
      }
      return state;
    });
  },

  /**
   * Set last read message
   */
  setLastReadMessage: (roomId, messageId) => {
    set((state) => ({
      lastReadMessageId: {
        ...state.lastReadMessageId,
        [roomId]: messageId,
      },
    }));
  },

  /**
   * Get read receipts for message
   */
  getReadReceipts: (messageId) => {
    return get().readReceipts[messageId] || [];
  },

  /**
   * Check if message is read by user
   */
  isMessageReadBy: (messageId, userId) => {
    const receipts = get().readReceipts[messageId] || [];
    return receipts.includes(userId);
  },

      /**
       * Clear messages for room
       */
      clearMessages: (roomId) => {
        set((state) => {
          const { [roomId]: removed, ...rest } = state.messages;
          return { messages: rest };
        });
      },

      /**
       * Get messages for room
       */
      getRoomMessages: (roomId) => {
        return get().messages[roomId] || [];
      },

      /**
       * Get unread count for room
       */
      getUnreadCount: (roomId) => {
        return get().unreadCounts[roomId] || 0;
      },

      /**
       * Mark room as read
       */
      markAsRead: (roomId) => {
        set((state) => ({
          unreadCounts: { ...state.unreadCounts, [roomId]: 0 },
        }));
      },

      /**
       * Clear all data
       */
      clear: () => {
        set({
          activeRoom: null,
          messages: {},
          typingUsers: {},
          unreadCounts: {},
          readReceipts: {},
          lastReadMessageId: {},
        });
      },
    }),
    {
      name: 'chat-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        messages: state.messages,
        unreadCounts: state.unreadCounts,
      }),
    }
  )
);

export default useChatStore;

