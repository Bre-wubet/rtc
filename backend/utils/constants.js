/**
 * Application Constants
 * Centralized constants for the application
 */

// Socket.IO Events
export const SOCKET_EVENTS = {
  // Connection
  CONNECTION: 'connection',
  DISCONNECT: 'disconnect',
  CONNECT_ERROR: 'connect_error',
  
  // Authentication
  AUTHENTICATE: 'authenticate',
  AUTHENTICATED: 'authenticated',
  AUTHENTICATION_FAILED: 'authentication_failed',
  
  // Room Events
  CREATE_ROOM: 'create_room',
  JOIN_ROOM: 'join_room',
  LEAVE_ROOM: 'leave_room',
  ROOM_JOINED: 'room_joined',
  ROOM_LEFT: 'room_left',
  ROOM_ERROR: 'room_error',
  
  // Participant Events
  USER_JOINED: 'user_joined',
  USER_LEFT: 'user_left',
  PARTICIPANT_UPDATED: 'participant_updated',
  
  // WebRTC Signaling
  OFFER: 'offer',
  ANSWER: 'answer',
  ICE_CANDIDATE: 'ice_candidate',
  ICE_CANDIDATES: 'ice_candidates',
  
  // Media Control
  MUTE_AUDIO: 'mute_audio',
  UNMUTE_AUDIO: 'unmute_audio',
  MUTE_VIDEO: 'mute_video',
  UNMUTE_VIDEO: 'unmute_video',
  MEDIA_TOGGLE: 'media_toggle',
  
  // Chat / Messages
  SEND_MESSAGE: 'send_message',
  MESSAGE_RECEIVED: 'message_received',
  MESSAGE_SENT: 'message_sent',
  MESSAGE_ERROR: 'message_error',
  
  // Presence
  UPDATE_PRESENCE: 'update_presence',
  PRESENCE_UPDATED: 'presence_updated',
  
  // Call Events
  CALL_START: 'call_start',
  CALL_END: 'call_end',
  CALL_ANSWER: 'call_answer',
  CALL_REJECT: 'call_reject',
  CALL_TIMEOUT: 'call_timeout',
  
  // Error Events
  ERROR: 'error',
  WARNING: 'warning',
};

// WebRTC Data Channel Labels
export const DATA_CHANNEL = {
  CHAT: 'chat',
  FILE_TRANSFER: 'file_transfer',
  SYSTEM: 'system',
};

// Message Types
export const MESSAGE_TYPE = {
  TEXT: 'TEXT',
  SIGNAL: 'SIGNAL',
  SYSTEM: 'SYSTEM',
  IMAGE: 'IMAGE',
  VIDEO: 'VIDEO',
  FILE: 'FILE',
};

// Call Types
export const CALL_TYPE = {
  VOICE: 'VOICE',
  VIDEO: 'VIDEO',
};

// Call Status
export const CALL_STATUS = {
  ONGOING: 'ONGOING',
  COMPLETED: 'COMPLETED',
  MISSED: 'MISSED',
  CANCELLED: 'CANCELLED',
};

// Room Types
export const ROOM_TYPE = {
  ONE_TO_ONE: 'ONE_TO_ONE',
  ONE_TO_MANY: 'ONE_TO_MANY',
  MANY_TO_ONE: 'MANY_TO_ONE',
  MANY_TO_MANY: 'MANY_TO_MANY',
};

// Room Roles
export const ROOM_ROLE = {
  HOST: 'HOST',
  MEMBER: 'MEMBER',
  GUEST: 'GUEST',
};

// User Status
export const USER_STATUS = {
  ONLINE: 'ONLINE',
  OFFLINE: 'OFFLINE',
  AWAY: 'AWAY',
  BUSY: 'BUSY',
};

// Default timeouts (in milliseconds)
export const TIMEOUTS = {
  CALL_ANSWER: 60000, // 60 seconds
  ICE_CONNECTION: 30000, // 30 seconds
  PEER_CONNECTION: 120000, // 2 minutes
};

// Rate limiting
export const RATE_LIMITS = {
  MESSAGES_PER_MINUTE: 30,
  CALLS_PER_HOUR: 10,
  FILE_UPLOADS_PER_HOUR: 5,
};

export default {
  SOCKET_EVENTS,
  DATA_CHANNEL,
  MESSAGE_TYPE,
  CALL_TYPE,
  CALL_STATUS,
  ROOM_TYPE,
  ROOM_ROLE,
  USER_STATUS,
  TIMEOUTS,
  RATE_LIMITS,
};

