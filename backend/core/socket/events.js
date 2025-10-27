/**
 * Socket.IO Event Names
 * Centralized event definitions for consistency
 */
export const SocketEvents = {
  // Connection Events
  CONNECTION: 'connection',
  DISCONNECT: 'disconnect',
  CONNECT_ERROR: 'connect_error',
  
  // Authentication
  AUTHENTICATE: 'authenticate',
  AUTHENTICATED: 'authenticated',
  AUTHENTICATION_FAILED: 'authentication_failed',
  
  // Room Management
  CREATE_ROOM: 'create_room',
  JOIN_ROOM: 'join_room',
  LEAVE_ROOM: 'leave_room',
  ROOM_JOINED: 'room_joined',
  ROOM_LEFT: 'room_left',
  ROOM_ERROR: 'room_error',
  ROOM_PARTICIPANTS: 'room_participants',
  
  // Participant Events
  USER_JOINED: 'user_joined',
  USER_LEFT: 'user_left',
  PARTICIPANT_JOINED: 'participant_joined',
  PARTICIPANT_LEFT: 'participant_left',
  PARTICIPANT_UPDATED: 'participant_updated',
  
  // WebRTC Signaling
  OFFER: 'offer',
  ANSWER: 'answer',
  ICE_CANDIDATE: 'ice_candidate',
  ICE_CANDIDATES: 'ice_candidates',
  SIGNALING_ERROR: 'signaling_error',
  
  // Media Control
  MUTE_AUDIO: 'mute_audio',
  UNMUTE_AUDIO: 'unmute_audio',
  MUTE_VIDEO: 'mute_video',
  UNMUTE_VIDEO: 'unmute_video',
  MEDIA_TOGGLE: 'media_toggle',
  MEDIA_STATE_CHANGED: 'media_state_changed',
  
  // Chat / Messages (Socket + DataChannel)
  SEND_MESSAGE: 'send_message',
  MESSAGE_RECEIVED: 'message_received',
  MESSAGE_SENT: 'message_sent',
  MESSAGE_ERROR: 'message_error',
  MESSAGE_READ: 'message_read',
  
  // Presence
  UPDATE_PRESENCE: 'update_presence',
  PRESENCE_UPDATED: 'presence_updated',
  USER_STATUS_CHANGED: 'user_status_changed',
  
  // Call Management
  CALL_START: 'call_start',
  CALL_END: 'call_end',
  CALL_ANSWER: 'call_answer',
  CALL_REJECT: 'call_reject',
  CALL_TIMEOUT: 'call_timeout',
  CALL_RINGING: 'call_ringing',
  CALL_BUSY: 'call_busy',
  INCOMING_CALL: 'incoming_call',
  
  // Error Events
  ERROR: 'error',
  WARNING: 'warning',
  NOTIFICATION: 'notification',
};

export default SocketEvents;

