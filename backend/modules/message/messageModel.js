/**
 * Message Model
 * Data validation and transformation for messages
 */
import { sanitizeInput } from '../../utils/helpers.js';
import { MESSAGE_TYPE } from '../../utils/constants.js';

/**
 * Validate message data
 */
export const validateMessageData = (data) => {
  const errors = [];

  if (!data.content || data.content.trim().length === 0) {
    errors.push('Message content is required');
  }

  if (data.content && data.content.length > 10000) {
    errors.push('Message content must be less than 10000 characters');
  }

  if (data.type && !Object.values(MESSAGE_TYPE).includes(data.type)) {
    errors.push(`Message type must be one of: ${Object.values(MESSAGE_TYPE).join(', ')}`);
  }

  if (errors.length > 0) {
    throw new Error(errors.join(', '));
  }

  return {
    content: sanitizeInput(data.content),
    type: data.type || 'TEXT',
  };
};

/**
 * Transform message for response
 */
export const transformMessageResponse = (message) => {
  return {
    id: message.id,
    content: message.content,
    type: message.type,
    sentAt: message.sentAt,
    readAt: message.readAt,
    sender: message.sender ? {
      id: message.sender.id,
      username: message.sender.username,
      avatarUrl: message.sender.avatarUrl,
    } : null,
  };
};

export default {
  validateMessageData,
  transformMessageResponse,
};

