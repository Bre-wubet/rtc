# WebRTC System Backend

A production-grade, reusable WebRTC system with Socket.IO for Express.js.

## Features

✅ Video & Voice Calling (WebRTC)  
✅ Real-time Chat (Socket.IO + DataChannels)  
✅ Flexible Topologies (1↔1, 1→many, many→1, many↔many)  
✅ Scalable Architecture (Redis adapter)  
✅ JWT Authentication  
✅ Rate Limiting  
✅ Type-Safe Database (Prisma)  

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

```bash
cp env.example .env
```

Edit `.env` with your configuration:
- Database URL
- JWT Secret
- Allowed Origins
- Redis (optional)
- TURN servers (optional)

### 3. Setup Database

```bash
npm run db:generate    # Generate Prisma client
npm run db:migrate      # Run migrations
```

### 4. Start Server

```bash
npm run dev    # Development mode with auto-reload
npm start      # Production mode
```

### 5. Verify Installation

```bash
curl http://localhost:5000/health
```

Expected response:
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "uptime": 1.234
}
```

## Project Structure

```
backend/
├── config/           # Configuration
├── core/             # Core logic (Socket.IO + WebRTC)
├── modules/          # Feature modules (auth, room, message)
├── middleware/       # Express middleware
├── services/         # Business logic
├── utils/            # Utilities
├── storage/          # File storage
├── server.js         # Entry point
└── app.js            # Express setup
```

## API Endpoints

### Authentication
```bash
POST   /api/auth/register      # Register user
POST   /api/auth/login         # Login
GET    /api/auth/me            # Get current user
PATCH  /api/auth/profile       # Update profile
```

### Rooms
```bash
POST   /api/rooms               # Create room
GET    /api/rooms/my            # Get user's rooms
GET    /api/rooms/:roomId       # Get room details
POST   /api/rooms/:roomId/join  # Join room
POST   /api/rooms/:roomId/leave # Leave room
DELETE /api/rooms/:roomId       # Delete room
```

### Messages
```bash
POST   /api/messages                        # Send message
GET    /api/messages/room/:roomId           # Get messages
PATCH  /api/messages/:messageId/read        # Mark as read
DELETE /api/messages/:messageId             # Delete message
```

## Socket.IO Events

See [ARCHITECTURE.md](./ARCHITECTURE.md) for complete event documentation.

### Example: Create Room
```javascript
socket.emit('create_room', {
  name: 'My Room',
  type: 'ONE_TO_ONE',
  isPrivate: false
});
```

### Example: WebRTC Signaling
```javascript
socket.emit('offer', {
  roomId: 'room-id',
  offer: sdpOffer,
  targetUserId: 'user-id' // Optional
});

socket.emit('ice_candidate', {
  roomId: 'room-id',
  candidate: iceCandidate
});
```

## Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `PORT` | Server port | No | `5000` |
| `DATABASE_URL` | PostgreSQL connection string | **Yes** | - |
| `JWT_SECRET` | Secret for JWT tokens | **Yes** | - |
| `ALLOWED_ORIGINS` | CORS allowed origins | No | `http://localhost:3000` |
| `REDIS_HOST` | Redis host | No | `localhost` |
| `REDIS_PORT` | Redis port | No | `6379` |
| `TURN_URLS` | TURN server URLs | No | - |
| `TURN_USERNAME` | TURN username | No | - |
| `TURN_CREDENTIAL` | TURN credential | No | - |

## Development

### Scripts
```bash
npm run dev          # Start with nodemon (auto-reload)
npm start            # Start production server
npm run db:generate  # Generate Prisma client
npm run db:push      # Push schema to database
npm run db:migrate   # Run migrations
npm run db:studio    # Open Prisma Studio
```

### Database Management
```bash
# Create migration
npx prisma migrate dev --name migration_name

# Reset database
npx prisma migrate reset

# View database
npm run db:studio
```

## Testing

### Manual Testing

1. **Health Check**
   ```bash
   curl http://localhost:5000/health
   ```

2. **Register User**
   ```bash
   curl -X POST http://localhost:5000/api/auth/register \
     -H "Content-Type: application/json" \
     -d '{
       "username": "testuser",
       "email": "test@example.com",
       "password": "password123"
     }'
   ```

3. **Login**
   ```bash
   curl -X POST http://localhost:5000/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{
       "username": "testuser",
       "password": "password123"
     }'
   ```

## Production Deployment

### 1. Build for Production
```bash
npm ci --only=production
NODE_ENV=production npm start
```

### 2. Environment Configuration
```env
NODE_ENV=production
DATABASE_URL=postgresql://user:pass@host:5432/db
JWT_SECRET=<strong-random-secret>
ALLOWED_ORIGINS=https://yourdomain.com
REDIS_HOST=redis.yourdomain.com
TURN_URLS=turn:your-turn-server.com:3478
```

### 3. Reverse Proxy (Nginx)
```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location /socket.io/ {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

### 4. Process Manager (PM2)
```bash
npm install -g pm2
pm2 start server.js --name webrtc-backend
pm2 save
pm2 startup
```

## Integration with Frontend

### React Example
```javascript
import io from 'socket.io-client';

const socket = io('http://localhost:5000', {
  auth: {
    token: 'your-socket-token'
  }
});

// Join room
socket.emit('join_room', { roomId: 'room-id' });

// WebRTC signaling
socket.on('offer', (data) => {
  // Handle offer
  const { offer, from } = data;
  // Create answer and send
});
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for complete integration guide.

## Troubleshooting

### Database Connection Issues
- Ensure PostgreSQL is running
- Check `DATABASE_URL` in `.env`
- Run `npm run db:migrate`

### Socket.IO Connection Issues
- Check CORS configuration in `.env`
- Verify Socket.IO authentication token
- Check Redis connection (for multi-server)

### WebRTC Issues
- Configure TURN servers for NAT traversal
- Check browser console for WebRTC errors
- Verify STUN/TURN server accessibility

## License

MIT License - Use freely in any project.

## Support

For detailed architecture documentation, see [ARCHITECTURE.md](./ARCHITECTURE.md).

