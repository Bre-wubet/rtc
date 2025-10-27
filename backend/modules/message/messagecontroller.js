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

export default {
  sendMessage,
  getMessages,
  markAsRead,
  deleteMessage,
};

