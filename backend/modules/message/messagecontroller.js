/**
 * Message Controller
 * REST API handlers for messages
 */
import messageService from './messageService.js';
import { sendSuccess, sendError } from '../../utils/response.js';

/**
 * Send message
 */
export const sendMessage = async (req, res) => {
  try {
    const message = await messageService.sendMessage({
      content: req.body.content,
      type: req.body.type || 'TEXT',
      senderId: req.userId,
      roomId: req.body.roomId,
    });

    return sendSuccess(res, message, 'Message sent successfully', 201);
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Get room messages
 */
export const getMessages = async (req, res) => {
  try {
    const { roomId } = req.params;
    const { limit, skip, before } = req.query;

    const messages = await messageService.getRoomMessages(roomId, {
      limit: limit ? parseInt(limit) : 50,
      skip: skip ? parseInt(skip) : 0,
      before,
    });

    return sendSuccess(res, messages, 'Messages retrieved successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Mark message as read
 */
export const markAsRead = async (req, res) => {
  try {
    const { messageId } = req.params;
    const message = await messageService.markAsRead(messageId);

    return sendSuccess(res, message, 'Message marked as read');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Delete message
 */
export const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    await messageService.deleteMessage(messageId, req.userId);

    return sendSuccess(res, null, 'Message deleted successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Get unread message count
 */
export const getUnreadCount = async (req, res) => {
  try {
    const count = await messageService.getUnreadCount(req.userId);

    return sendSuccess(res, { count }, 'Unread count retrieved successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Get unread messages for a room
 */
export const getUnreadMessages = async (req, res) => {
  try {
    const { roomId } = req.params;
    const messages = await messageService.getUnreadMessages(roomId, req.userId);

    return sendSuccess(res, messages, 'Unread messages retrieved successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Mark all messages in room as read
 */
export const markRoomAsRead = async (req, res) => {
  try {
    const { roomId } = req.params;
    await messageService.markRoomAsRead(roomId, req.userId);

    return sendSuccess(res, null, 'Room marked as read successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Upload media file for message
 */
export const uploadMedia = async (req, res) => {
  try {
    if (!req.file) {
      return sendError(res, 'No file uploaded', 400);
    }

    const { roomId, caption } = req.body;

    if (!roomId) {
      return sendError(res, 'Room ID is required', 400);
    }

    // Get file URL
    const baseUrl = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;
    const mediaUrl = `${baseUrl}/uploads/messages/${req.file.filename}`;

    // Determine message type based on file mimetype
    let messageType = 'FILE';
    if (req.file.mimetype.startsWith('image/')) {
      messageType = 'IMAGE';
    } else if (req.file.mimetype.startsWith('video/')) {
      messageType = 'VIDEO';
    }

    // Create message with media
    const message = await messageService.sendMessage({
      content: caption || mediaUrl,
      type: messageType,
      senderId: req.userId,
      roomId,
      mediaUrl,
      fileName: req.file.originalname,
      fileSize: req.file.size,
    });

    return sendSuccess(res, { 
      mediaUrl, 
      message,
      fileName: req.file.originalname,
      fileSize: req.file.size,
      type: messageType
    }, 'Media uploaded successfully', 201);
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

export default {
  sendMessage,
  getMessages,
  markAsRead,
  deleteMessage,
  getUnreadCount,
  getUnreadMessages,
  markRoomAsRead,
  uploadMedia,
};

