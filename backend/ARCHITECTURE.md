# WebRTC System Architecture

## Overview

This is a **production-grade, reusable WebRTC system** built with Express.js, Socket.IO, and Prisma. It supports video/voice calling, SMS-like chat via WebRTC DataChannels, and flexible topologies (1↔1, 1→many, many→1, many↔many).

## Architecture Highlights

### ✅ Features
- **Video & Voice Calling**: Full WebRTC peer-to-peer and SFU support
- **Real-time Chat**: Socket.IO + WebRTC DataChannels
- **Flexible Topologies**: ONE_TO_ONE, ONE_TO_MANY, MANY_TO_ONE, MANY_TO_MANY
- **Scalable**: Redis adapter for multi-server deployments
- **Secure**: JWT authentication, rate limiting, CORS protection
- **Easy Integration**: Drop into any ERP, CRM, LMS, or SaaS project

## Folder Structure

```
backend/
├── config/              # Configuration files
│   ├── env.js           # Environment variables
│   ├── db.js            # Prisma database connection
│   ├── redis.js         # Redis client
│   ├── turn.js          # TURN server configuration
│   └── mediasoupConfig.js  # SFU configuration (optional)
│
├── core/                # Core WebRTC & Socket.IO logic
│   ├── socket/          # Socket.IO handlers
│   │   ├── index.js            # Socket.IO server setup
│   │   ├── roomManager.js      # Room create/join/leave
│   │   ├── signalingHandlers.js # WebRTC offer/answer/ICE
│   │   ├── chatHandler.js       # Chat messages
│   │   ├── presenceHandler.js   # User presence
│   │   └── events.js            # Event names
│   │
│   └── webrtc/         # WebRTC utilities
│       ├── peerManager.js   # Peer connection management
│       ├── mediaRouter.js   # Media routing (SFU)
│       ├── dataChannel.js   # DataChannel handling
│       └── rtcUtils.js      # WebRTC utilities
│
├── modules/             # Feature modules
│   ├── auth/            # Authentication
│   │   ├── authController.js
│   │   ├── authService.js
│   │   ├── authRoute.js
│   │   └── authUtils.js
│   │
│   ├── room/            # Room management
│   │   ├── roomController.js
│   │   ├── roomService.js
│   │   ├── roomRoutes.js
│   │   └── roomModel.js
│   │
│   └── message/         # Message handling
│       ├── messagecontroller.js
│       ├── messageService.js
│       ├── messageRoutes.js
│       └── messageModel.js
│
├── middleware/          # Express middleware
│   ├── authMiddleware.js    # JWT validation
│   ├── socketAuth.js        # Socket authentication
│   ├── errorHandler.js      # Error handling
│   └── rateLimiter.js       # Rate limiting
│
├── services/            # Business logic services
│   ├── chatService.js          # Chat persistence
│   ├── notificationService.js  # Push/email notifications
│   ├── recordingService.js     # Call recording
│   ├── turnService.js          # TURN credentials
│   └── analyticsService.js     # Analytics tracking
│
├── utils/               # Utility functions
│   ├── logger.js        # Winston logger
│   ├── jwt.js          # JWT utilities
│   ├── response.js     # Response formatters
│   ├── constants.js    # Application constants
│   └── helpers.js      # Helper functions
│
├── storage/            # File storage
│   ├── uploads/        # User uploads
│   └── recordings/     # Call recordings
│
├── server.js           # Entry point
├── app.js              # Express app setup
└── package.json        # Dependencies
```

## Data Model (Prisma Schema)

### Core Models

**User**: User accounts with online/offline status
```prisma
model User {
  id              String
  username        String  @unique
  email           String? @unique
  phoneNumber     String?
  passwordHash    String?
  avatarUrl       String?
  status          UserStatus  // ONLINE, OFFLINE, AWAY, BUSY
  lastSeen        DateTime?
}
```

**Room**: Communication rooms with flexible topologies
```prisma
model Room {
  id            String
  name          String?
  type          RoomType  // ONE_TO_ONE, ONE_TO_MANY, MANY_TO_ONE, MANY_TO_MANY
  isPrivate     Boolean
  participants  RoomParticipant[]
  messages      Message[]
  calls         Call[]
}
```

**RoomParticipant**: Tracks users in rooms with media states
```prisma
model RoomParticipant {
  id         String
  role       RoomRole  // HOST, MEMBER, GUEST
  joinedAt   DateTime
  leftAt     DateTime?
  muted      Boolean
  videoOn    Boolean
  audioOn    Boolean
}
```

**Message**: Chat messages with various types
```prisma
model Message {
  id          String
  content     String?
  type        MessageType  // TEXT, SIGNAL, SYSTEM, IMAGE, VIDEO, FILE
  sentAt      DateTime
  readAt      DateTime?
}
```

**Call**: Call tracking with duration and status
```prisma
model Call {
  id             String
  callType       CallType  // VOICE, VIDEO
  startedAt      DateTime
  endedAt        DateTime?
  duration       Int?
  status         CallStatus  // ONGOING, COMPLETED, MISSED, CANCELLED
}
```

## Signaling Protocol

### Socket.IO Events

#### Room Management
```javascript
// Create room
socket.emit('create_room', {
  name: 'Room Name',
  type: 'ONE_TO_ONE',
  isPrivate: false,
  participantIds: ['user-id-1', 'user-id-2']
});

// Join room
socket.emit('join_room', { roomId: 'room-id' });

// Leave room
socket.emit('leave_room', { roomId: 'room-id' });
```

#### WebRTC Signaling
```javascript
// Send offer
socket.emit('offer', {
  roomId: 'room-id',
  offer: sdpOffer,
  targetUserId: 'target-user-id' // Optional for p2p
});

// Send answer
socket.emit('answer', {
  roomId: 'room-id',
  answer: sdpAnswer,
  targetUserId: 'target-user-id'
});

// Send ICE candidate
socket.emit('ice_candidate', {
  roomId: 'room-id',
  candidate: iceCandidate,
  targetUserId: 'target-user-id'
});
```

#### Media Control
```javascript
// Toggle media
socket.emit('media_toggle', {
  roomId: 'room-id',
  audioOn: false,  // Mute
  videoOn: true     // Keep video
});
```

#### Chat/Messaging
```javascript
// Send message via Socket.IO
socket.emit('send_message', {
  roomId: 'room-id',
  content: 'Hello!',
  type: 'TEXT'
});

// Send via WebRTC DataChannel (peer-to-peer)
// Messages go through data channel for lower latency
```

## Implementation Notes

### 1. **Authentication**
- REST API: JWT Bearer tokens in `Authorization` header
- Socket.IO: Socket tokens via `socket.handshake.auth.token`
- Both validated by middleware before handling requests

### 2. **Room Topologies**
- **ONE_TO_ONE**: Peer-to-peer, direct media exchange
- **ONE_TO_MANY**: Host broadcasts to multiple participants
- **MANY_TO_ONE**: Multiple senders to one receiver
- **MANY_TO_MANY**: SFU mode using mediasoup (optional)

### 3. **Scaling Patterns**
- **Redis Adapter**: Multi-server Socket.IO scaling
- **Horizontal Scaling**: Load balance HTTP + Socket.IO
- **Database Pooling**: Prisma connection pooling
- **CDN for Media**: Static assets (recordings, uploads)

### 4. **Security**
- Rate limiting on REST API and Socket.IO
- CORS protection for allowed origins
- JWT token expiration and rotation
- Input sanitization and validation
- SQL injection protection via Prisma

### 5. **Failure Modes**
- **Network Disconnection**: ICE reconnection with fallback TURN
- **Server Restart**: Graceful shutdown with room state persistence
- **TURN Failure**: Automatic fallback to public STUN servers
- **Database Failure**: Retry logic with exponential backoff

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Setup Environment
```bash
cp backend/env.example backend/.env
# Edit .env with your configuration
```

### 3. Setup Database
```bash
npm run db:generate    # Generate Prisma client
npm run db:migrate      # Run migrations
```

### 4. Start Server
```bash
npm run dev  # Development mode
npm start    # Production mode
```

### 5. Test Connection
```bash
curl http://localhost:5000/health
```

## Integration Guide

### Add to Existing Project

1. **Copy Backend Files**
   ```bash
   cp -r backend/config ../your-project/
   cp -r backend/core ../your-project/
   cp -r backend/middleware ../your-project/
   cp -r backend/services ../your-project/
   cp -r backend/utils ../your-project/
   ```

2. **Update package.json**
   - Add dependencies from `backend/package.json`

3. **Merge Prisma Schema**
   - Add models to your existing `schema.prisma`
   - Run `npx prisma migrate dev`

4. **Import Socket.IO**
   ```javascript
   import { initializeSocketIO } from './core/socket/index.js';
   
   const io = await initializeSocketIO(httpServer);
   ```

5. **Add Routes**
   ```javascript
   import authRoutes from './modules/auth/authRoute.js';
   import roomRoutes from './modules/room/roomRoutes.js';
   
   app.use('/api/auth', authRoutes);
   app.use('/api/rooms', roomRoutes);
   ```

## Production Deployment

### Environment Variables
```bash
NODE_ENV=production
DATABASE_URL=postgresql://...
REDIS_HOST=redis.example.com
ALLOWED_ORIGINS=https://yourdomain.com
JWT_SECRET=strong-random-secret
TURN_URLS=turn:your-turn-server.com:3478
```

### Docker Support (Optional)
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
CMD ["npm", "start"]
```

### Monitoring
- Winston logs → CloudWatch / LogDNA
- Health check endpoint: `/health`
- Socket.IO adapter for Redis → Redis monitoring
- Prisma query logging → Database performance

## API Documentation

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `PATCH /api/auth/profile` - Update profile

### Rooms
- `POST /api/rooms` - Create room
- `GET /api/rooms/my` - Get user's rooms
- `GET /api/rooms/:roomId` - Get room details
- `POST /api/rooms/:roomId/join` - Join room
- `POST /api/rooms/:roomId/leave` - Leave room
- `DELETE /api/rooms/:roomId` - Delete room

### Messages
- `POST /api/messages` - Send message
- `GET /api/messages/room/:roomId` - Get room messages
- `PATCH /api/messages/:messageId/read` - Mark as read
- `DELETE /api/messages/:messageId` - Delete message

## License

MIT License - Feel free to use in any project.

