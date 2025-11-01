/**
 * Chat Service
 * Handles chat-specific operations and utilities
 */
import useChatStore from '../store/useChatStore.js';
import messageApi from '../api/messageApi.js';
import useSocketStore from '../store/useSocketStore.js';
import { SOCKET_EVENTS } from '../utils/constants.js';

class ChatService {
  /**
   * Send a text message
   * @param {string} roomId - Room ID
   * @param {string} content - Message content
   * @param {string} type - Message type (default: TEXT)
   * @returns {Promise<Object>} Sent message
   */
  async sendMessage(roomId, content, type = 'TEXT') {
    try {
      // Optimistic update handled by useChat hook
      // This method can be used for direct API calls if needed
      const response = await messageApi.sendMessage({
        roomId,
        content,
        type,
      });
      return response;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }

  /**
   * Send a media message (image, video, file)
   * @param {string} roomId - Room ID
   * @param {File} file - File to upload
   * @param {string} type - Message type (IMAGE, VIDEO, FILE)
   * @returns {Promise<Object>} Sent message
   */
  async sendMediaMessage(roomId, file, type = 'FILE') {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('roomId', roomId);
      formData.append('type', type);

      const uploadResponse = await messageApi.uploadMedia(formData);
      
      // Send message with media URL
      return await this.sendMessage(roomId, uploadResponse.url, type);
    } catch (error) {
      console.error('Error sending media message:', error);
      throw error;
    }
  }

  /**
   * Load message history for a room
   * @param {string} roomId - Room ID
   * @param {Object} options - Query options (limit, skip, before)
   * @returns {Promise<Array>} Messages
   */
  async loadMessageHistory(roomId, options = {}) {
    try {
      const messages = await messageApi.getRoomMessages(roomId, options);
      const { addMessages } = useChatStore.getState();
      addMessages(roomId, messages);
      return messages;
    } catch (error) {
      console.error('Error loading message history:', error);
      throw error;
    }
  }

  /**
   * Mark messages as read for a room
   * @param {string} roomId - Room ID
   */
  markRoomAsRead(roomId) {
    try {
      const { markAsRead } = useChatStore.getState();
      markAsRead(roomId);
    } catch (error) {
      console.error('Error marking room as read:', error);
    }
  }

  /**
   * Get unread message count for a room
   * @param {string} roomId - Room ID
   * @returns {number} Unread count
   */
  getUnreadCount(roomId) {
    try {
      const { unreadCounts } = useChatStore.getState();
      return unreadCounts[roomId] || 0;
    } catch (error) {
      console.error('Error getting unread count:', error);
      return 0;
    }
  }

  /**
   * Clear messages for a room
   * @param {string} roomId - Room ID
   */
  clearMessages(roomId) {
    try {
      const { clearMessages } = useChatStore.getState();
      clearMessages(roomId);
    } catch (error) {
      console.error('Error clearing messages:', error);
    }
  }

  /**
   * Set typing indicator for user in a room
   * @param {string} roomId - Room ID
   * @param {boolean} isTyping - Whether user is typing
   * @param {Object} socket - Socket instance (optional, can be passed from hook)
   */
  setTyping(roomId, isTyping, socket = null) {
    try {
      // This would typically emit a socket event
      // Implementation depends on socket handler
      if (!socket) {
        // Try to get socket from store if available
        const { emit } = useSocketStore.getState();
        if (emit && isTyping) {
          emit(SOCKET_EVENTS.TYPING_START, { roomId });
        } else if (emit && !isTyping) {
          emit(SOCKET_EVENTS.TYPING_STOP, { roomId });
        }
      } else {
        if (isTyping) {
          socket.emit(SOCKET_EVENTS.TYPING_START, { roomId });
        } else {
          socket.emit(SOCKET_EVENTS.TYPING_STOP, { roomId });
        }
      }
    } catch (error) {
      console.error('Error setting typing indicator:', error);
    }
  }

  /**
   * Delete a message
   * @param {string} messageId - Message ID
   * @param {string} roomId - Room ID
   * @returns {Promise<void>}
   */
  async deleteMessage(messageId, roomId) {
    try {
      await messageApi.deleteMessage(messageId);
      const { removeMessage } = useChatStore.getState();
      removeMessage(roomId, messageId);
    } catch (error) {
      console.error('Error deleting message:', error);
      throw error;
    }
  }
}

export default new ChatService();

