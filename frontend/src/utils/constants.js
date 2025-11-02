/**
 * Application Constants
 * Centralized constants for the application
 */

// Socket Events
export const SOCKET_EVENTS = {
  // Connection
  CONNECT: 'connect',
  DISCONNECT: 'disconnect',
  CONNECT_ERROR: 'connect_error',

  // Authentication
  AUTHENTICATE: 'authenticate',
  AUTHENTICATED: 'authenticated',

  // Room Management
  CREATE_ROOM: 'create_room',
  JOIN_ROOM: 'join_room',
  LEAVE_ROOM: 'leave_room',
  ROOM_JOINED: 'room_joined',
  ROOM_LEFT: 'room_left',
  USER_JOINED: 'user_joined',
  USER_LEFT: 'user_left',
  ROOM_DATA: 'room_data',
  UPDATE_ROOM: 'update_room',
  ROOM_UPDATED: 'room_updated',
  REMOVE_PARTICIPANT: 'remove_participant',
  MUTE_PARTICIPANT: 'mute_participant',
  DISABLE_VIDEO: 'disable_video',

  // WebRTC Signaling
  OFFER: 'offer',
  ANSWER: 'answer',
  ICE_CANDIDATE: 'ice_candidate',

  // Media Control
  MEDIA_TOGGLE: 'media_toggle',
  MEDIA_STATE_CHANGED: 'media_state_changed',

  // Messages
  SEND_MESSAGE: 'send_message',
  MESSAGE_RECEIVED: 'message_received',
  TYPING_START: 'typing_start',
  TYPING_STOP: 'typing_stop',
  MESSAGE_READ: 'message_read',

  // Calls
  START_CALL: 'start_call',
  END_CALL: 'end_call',
  INCOMING_CALL: 'incoming_call',
  ACCEPT_CALL: 'accept_call',
  REJECT_CALL: 'reject_call',
  
  // Presence
  PRESENCE_UPDATE: 'presence_update',
  PRESENCE_UPDATED: 'presence_updated',
  USER_STATUS_CHANGED: 'user_status_changed',
  
  // Screen Share
  SCREEN_SHARE_START: 'screen_share_start',
  SCREEN_SHARE_STOP: 'screen_share_stop',
  
  // Participants
  PARTICIPANT_JOINED: 'participant_joined',
  PARTICIPANT_LEFT: 'participant_left',
  ADD_PARTICIPANTS: 'add_participants',
  PARTICIPANTS_ADDED: 'participants_added',
  PARTICIPANTS_ADDED_SUCCESS: 'participants_added_success',
  
  // Room Invitations
  ROOM_INVITATION: 'room_invitation',
  ROOM_INVITATION_ACCEPTED: 'room_invitation_accepted',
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

// Message Types
export const MESSAGE_TYPE = {
  TEXT: 'TEXT',
  IMAGE: 'IMAGE',
  VIDEO: 'VIDEO',
  FILE: 'FILE',
  SYSTEM: 'SYSTEM',
};

// Call Types
export const CALL_TYPE = {
  VOICE: 'VOICE',
  VIDEO: 'VIDEO',
};

// WebRTC Configuration
export const RTC_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

// API Configuration
export const API_CONFIG = {
  BASE_URL: import.meta.env.VITE_API_URL || 'http://localhost:4000',
  TIMEOUT: 30000,
};

export default {
  SOCKET_EVENTS,
  ROOM_TYPE,
  USER_STATUS,
  MESSAGE_TYPE,
  CALL_TYPE,
  RTC_CONFIG,
  API_CONFIG,
};

