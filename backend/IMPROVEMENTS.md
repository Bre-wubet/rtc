# WebRTC System - Feature Improvements

## Overview
This document outlines the improvements made to the WebRTC system based on the Prisma schema and existing project structure.

## New Features Added

### 1. Call Management System ✅
**Files Created:**
- `backend/services/callService.js` - Call tracking and management
- `backend/modules/call/callController.js` - REST API for calls
- `backend/modules/call/callRoutes.js` - Call routes
- `backend/core/socket/callHandler.js` - Real-time call events

**Endpoints Added:**
- `GET /api/calls/history` - Get user's call history
- `GET /api/calls/ongoing` - Get ongoing calls
- `GET /api/calls/:callId` - Get specific call details

**Socket Events Added:**
- `start_call` - Start a new call
- `end_call` - End an ongoing call
- `accept_call` - Accept incoming call
- `reject_call` - Reject incoming call
- `incoming_call` - Receive incoming call notification

**Features:**
- Tracks call start/end times
- Calculates call duration
- Supports multiple call statuses (ONGOING, COMPLETED, MISSED, CANCELLED)
- Real-time call notifications
- Call history retrieval

### 2. User Search & Discovery ✅
**Files Modified:**
- `backend/modules/auth/authService.js`
- `backend/modules/auth/authController.js`
- `backend/modules/auth/authRoute.js`

**Endpoints Added:**
- `GET /api/auth/search?q=username` - Search users by username or email
- `GET /api/auth/contacts` - Get online contacts

**Features:**
- Case-insensitive search
- Search by username or email
- Limit and pagination support
- Excludes current user from results
- Get all users you've interacted with

### 3. Unread Message Tracking ✅
**Files Modified:**
- `backend/modules/message/messageService.js`
- `backend/modules/message/messagecontroller.js`
- `backend/modules/message/messageRoutes.js`

**Endpoints Added:**
- `GET /api/messages/unread/count` - Get total unread message count
- `GET /api/messages/room/:roomId/unread` - Get unread messages for a room
- `PATCH /api/messages/room/:roomId/read-all` - Mark all messages in room as read

**Features:**
- Track unread message count across all rooms
- Get unread messages per room
- Mark all messages as read with one request
- Excludes messages sent by the user

### 4. Password Management ✅
**Files Modified:**
- `backend/modules/auth/authService.js`
- `backend/modules/auth/authController.js`
- `backend/modules/auth/authRoute.js`

**Endpoints Added:**
- `POST /api/auth/change-password` - Change user password

**Features:**
- Verify old password before changing
- Password strength validation (minimum 6 characters)
- Secure password hashing with bcrypt

## API Endpoints Summary

### Authentication (`/api/auth`)
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `PATCH /api/auth/profile` - Update profile
- `POST /api/auth/change-password` - Change password **[NEW]**
- `GET /api/auth/search?q=query` - Search users **[NEW]**
- `GET /api/auth/contacts` - Get online contacts **[NEW]**

### Rooms (`/api/rooms`)
- `POST /api/rooms` - Create room
- `GET /api/rooms/my` - Get user's rooms
- `GET /api/rooms/:roomId` - Get room details
- `POST /api/rooms/:roomId/join` - Join room
- `POST /api/rooms/:roomId/leave` - Leave room
- `DELETE /api/rooms/:roomId` - Delete room

### Messages (`/api/messages`)
- `POST /api/messages` - Send message
- `GET /api/messages/room/:roomId` - Get room messages
- `GET /api/messages/room/:roomId/unread` - Get unread messages **[NEW]**
- `GET /api/messages/unread/count` - Get unread count **[NEW]**
- `PATCH /api/messages/room/:roomId/read-all` - Mark room as read **[NEW]**
- `PATCH /api/messages/:messageId/read` - Mark message as read
- `DELETE /api/messages/:messageId` - Delete message

### Calls (`/api/calls`)
- `GET /api/calls/history` - Get call history **[NEW]**
- `GET /api/calls/ongoing` - Get ongoing calls **[NEW]**
- `GET /api/calls/:callId` - Get call details **[NEW]**

## Socket.IO Events Summary

### Existing Events
- Room management: `create_room`, `join_room`, `leave_room`
- WebRTC signaling: `offer`, `answer`, `ice_candidate`
- Media control: `media_toggle`
- Chat: `send_message`
- Presence: `update_presence`

### New Call Events
- `start_call` - Initiate a call
- `end_call` - End a call
- `accept_call` - Accept incoming call
- `reject_call` - Reject incoming call
- `incoming_call` - Receive incoming call notification
- `call_started` - Call initiated successfully
- `call_ended` - Call ended
- `call_accepted` - Call accepted
- `call_rejected` - Call rejected
- `call_error` - Call error occurred

## Database Models (Already in Schema)

### User Model
- Authentication and profile management
- Status tracking (ONLINE, OFFLINE, AWAY, BUSY)
- Presence tracking

### Room Model
- Multiple room types (ONE_TO_ONE, ONE_TO_MANY, MANY_TO_ONE, MANY_TO_MANY)
- Private/public rooms
- Participant management with roles (HOST, MEMBER, GUEST)

### Message Model
- Multiple message types (TEXT, SIGNAL, SYSTEM, IMAGE, VIDEO, FILE)
- Read receipt tracking
- Timestamps for sent and read

### Call Model
- Call tracking with duration
- Multiple statuses (ONGOING, COMPLETED, MISSED, CANCELLED)
- Support for both VOICE and VIDEO calls
- Room-based and direct calls

### MediaStream Model
- Track recorded media streams
- Duration and URL storage

### Presence Model
- Online status tracking
- Last active timestamp

### SMSLog Model
- SMS notification tracking
- Multiple provider support

## Implementation Details

### Call Service
The call service provides comprehensive call management:
- **startCall**: Creates a new call record with initial status
- **endCall**: Marks call as completed and calculates duration
- **getCallById**: Retrieves specific call with full details
- **getUserCallHistory**: Gets all calls for a user with filtering
- **getOngoingCalls**: Lists all active calls for a user
- **updateCallStatus**: Updates call status (e.g., ONGOING to COMPLETED)
- **createMediaStream**: Links media stream to call

### User Search
The search functionality supports:
- Case-insensitive username and email search
- Result limiting and pagination
- Excludes current user from results
- Returns user profile with status

### Unread Messages
Enhanced message tracking includes:
- Total unread count across all rooms
- Per-room unread message lists
- Bulk mark as read functionality
- Automatically excludes user's own messages

### Password Management
Secure password changes with:
- Old password verification
- New password strength requirements
- Bcrypt hashing
- Error handling for invalid passwords

## Usage Examples

### Search for Users
```bash
GET /api/auth/search?q=john&limit=20
Authorization: Bearer <token>
```

### Get Unread Count
```bash
GET /api/messages/unread/count
Authorization: Bearer <token>
```

### Get Call History
```bash
GET /api/calls/history?status=COMPLETED&callType=VIDEO
Authorization: Bearer <token>
```

### Start a Call (Socket.IO)
```javascript
socket.emit('start_call', {
  callType: 'VIDEO',
  roomId: 'room-123',
  receiverId: 'user-456'
});
```

### Change Password
```bash
POST /api/auth/change-password
Authorization: Bearer <token>
Content-Type: application/json

{
  "oldPassword": "oldpass",
  "newPassword": "newpass"
}
```

## Testing
All endpoints are protected with JWT authentication. Test the endpoints using:
- Postman or similar tool
- Include `Authorization: Bearer <token>` header
- Follow REST API conventions

## Future Enhancements (Potential)
- WebRTC recording integration
- Screen sharing support
- Group call management
- Call quality metrics
- Advanced presence features
- User blocking functionality
- Message reactions
- File upload endpoints

## Notes
- All new features follow existing code patterns
- Error handling is consistent throughout
- Logging is implemented for debugging
- All routes are protected with authentication
- Database queries are optimized with Prisma

