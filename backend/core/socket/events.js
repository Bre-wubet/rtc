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
  ADD_PARTICIPANTS: 'add_participants',
  PARTICIPANTS_ADDED: 'participants_added',
  PARTICIPANTS_ADDED_SUCCESS: 'participants_added_success',
  REMOVE_PARTICIPANT: 'remove_participant',
  PARTICIPANT_REMOVED: 'participant_removed',
  PARTICIPANT_REMOVED_SUCCESS: 'participant_removed_success',
  UPDATE_ROOM: 'update_room',
  ROOM_UPDATED: 'room_updated',
  GET_ROOM_DETAILS: 'get_room_details',
  ROOM_DETAILS: 'room_details',
  ROOM_INVITATION: 'room_invitation',
  ROOM_INVITATION_ACCEPTED: 'room_invitation_accepted',
  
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
  
  // Screen Sharing
  SCREEN_SHARE_START: 'screen_share_start',
  SCREEN_SHARE_STOP: 'screen_share_stop',
  SCREEN_SHARE_STARTED: 'screen_share_started',
  SCREEN_SHARE_STOPPED: 'screen_share_stopped',
  
  // Chat / Messages (Socket + DataChannel)
  SEND_MESSAGE: 'send_message',
  MESSAGE_RECEIVED: 'message_received',
  MESSAGE_SENT: 'message_sent',
  MESSAGE_ERROR: 'message_error',
  MESSAGE_READ: 'message_read',
  GET_MESSAGE_HISTORY: 'get_message_history',
  MESSAGE_HISTORY: 'message_history',
  
  // Presence
  UPDATE_PRESENCE: 'update_presence',
  PRESENCE_UPDATED: 'presence_updated',
  USER_STATUS_CHANGED: 'user_status_changed',
  USER_TYPING: 'user_typing',
  USER_STOPPED_TYPING: 'user_stopped_typing',
  TYPING_START: 'typing_start',
  TYPING_STOP: 'typing_stop',
  TYPING_INDICATOR: 'typing_indicator',
  GET_ONLINE_USERS: 'get_online_users',
  ONLINE_USERS: 'online_users',
  
  // Call Management
  START_CALL: 'start_call',
  END_CALL: 'end_call',
  ACCEPT_CALL: 'accept_call',
  REJECT_CALL: 'reject_call',
  INCOMING_CALL: 'incoming_call',
  CALL_STARTED: 'call_started',
  CALL_ENDED: 'call_ended',
  CALL_ACCEPTED: 'call_accepted',
  CALL_REJECTED: 'call_rejected',
  CALL_ERROR: 'call_error',
  
  // SFU (Selective Forwarding Unit)
  GET_ROUTER_CAPABILITIES: 'get_router_capabilities',
  ROUTER_CAPABILITIES: 'router_capabilities',
  CREATE_TRANSPORT: 'create_transport',
  TRANSPORT_CREATED: 'transport_created',
  CONNECT_TRANSPORT: 'connect_transport',
  TRANSPORT_CONNECTED: 'transport_connected',
  PUBLISH: 'publish',
  PUBLISHED: 'published',
  UNPUBLISH: 'unpublish',
  UNPUBLISHED: 'unpublished',
  SUBSCRIBE: 'subscribe',
  SUBSCRIBED: 'subscribed',
  RESUME_CONSUMER: 'resume_consumer',
  CONSUMER_RESUMED: 'consumer_resumed',
  PRODUCER_ADDED: 'producer_added',
  PRODUCER_REMOVED: 'producer_removed',
  LEAVE_SFU_ROOM: 'leave_sfu_room',
  SFU_ROOM_LEFT: 'sfu_room_left',
  SFU_ERROR: 'sfu_error',
  
  // Error Events
  ERROR: 'error',
  WARNING: 'warning',
  NOTIFICATION: 'notification',
};

export default SocketEvents;

