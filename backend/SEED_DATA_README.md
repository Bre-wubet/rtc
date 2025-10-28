# Seed Data Guide

## Overview
The project includes comprehensive seed data to populate the database with test data including users, rooms, messages, calls, and more.

## Quick Start

### 1. Setup Database
First, make sure your database is configured:

```bash
# Make sure you have a .env file with DATABASE_URL
cp .env.example .env
```

### 2. Run Migrations
```bash
npm run db:migrate
```

### 3. Run Seed
```bash
npm run db:seed
```

Or use Prisma's built-in seed command:
```bash
npx prisma db seed
```

## What Gets Created

### Users (5 test users)
| Username | Email | Password | Status | Role |
|----------|-------|----------|--------|------|
| alice | alice@example.com | password123 | ONLINE | Host in multiple rooms |
| bob | bob@example.com | password123 | ONLINE | Active participant |
| charlie | charlie@example.com | password123 | OFFLINE | With unread messages |
| diana | diana@example.com | password123 | AWAY | Group member |
| eve | eve@example.com | password123 | BUSY | Webinar attendee |

### Rooms (4 rooms)
1. **Private 1-to-1 Room** (Alice ↔ Bob)
   - Private conversation
   - 3 messages (2 unread by Bob)
   
2. **Project Discussion** (Group Room)
   - Type: MANY_TO_MANY
   - Participants: Alice, Bob, Charlie
   - 3 messages (all read)
   
3. **Webinar - Tech Trends 2024**
   - Type: ONE_TO_MANY (broadcast)
   - Participants: Alice (host), Bob, Diana, Eve (guests)
   - 2 messages
   
4. **Private 1-to-1 Room** (Charlie ↔ Diana)
   - Private conversation
   - 2 messages (1 read, 1 unread)

### Calls (4 call records)
1. **Completed Video Call**
   - Alice → Bob (25 minutes duration)
   - Status: COMPLETED
   - With recording

2. **Ongoing Voice Call**
   - Charlie → Diana
   - Status: ONGOING
   - Started 5 minutes ago

3. **Missed Call**
   - Alice → Diana
   - Status: MISSED
   - No response

4. **Ongoing Group Call**
   - Alice (host) in webinar room
   - Status: ONGOING
   - Started 10 minutes ago

### Messages (10 messages)
- Mix of TEXT and SYSTEM messages
- Some marked as read, some unread
- Distributed across different rooms

### Other Data
- 3 Presence records (online/offline tracking)
- 2 MediaStream records (call recordings)
- 2 SMS logs (notification tracking)

## Testing the Data

### API Testing

#### Login as Alice
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "alice",
    "password": "password123"
  }'
```

#### Search for Users
```bash
curl -X GET "http://localhost:5000/api/auth/search?q=bob" \
  -H "Authorization: Bearer <token>"
```

#### Get Room Messages
```bash
curl -X GET "http://localhost:5000/api/messages/room/<roomId>" \
  -H "Authorization: Bearer <token>"
```

#### Get Unread Count
```bash
curl -X GET "http://localhost:5000/api/messages/unread/count" \
  -H "Authorization: Bearer <token>"
```

#### Get Call History
```bash
curl -X GET "http://localhost:5000/api/calls/history" \
  -H "Authorization: Bearer <token>"
```

## Database Visualization

Use Prisma Studio to view the database:
```bash
npm run db:studio
```

This opens a web interface at `http://localhost:5555` where you can:
- Browse all tables
- View relationships
- Edit data in real-time
- Test queries

## Resetting Data

To reset the database and reseed:

```bash
# Option 1: Reset and reseed
npm run db:migrate reset

# Option 2: Manually clear and reseed
npx prisma migrate reset

# Then run seed again
npm run db:seed
```

## Seed Script Location
- **File**: `backend/prisma/seed.js`
- **Command**: `npm run db:seed`

## Data Relationships

```
Users
├── Rooms (via participants)
│   ├── Messages
│   └── Calls
├── Presence
├── Calls Initiated
├── Calls Received
├── SMS Logs
└── Messages Sent
```

## Notes

- All passwords are hashed with bcrypt
- Default password for all users: `password123`
- Avatars use https://pravatar.cc for consistent test images
- Dates are set with realistic timestamps
- Some messages are marked as read to demonstrate read receipts
- Call durations are calculated in seconds

## Customization

To customize the seed data, edit `backend/prisma/seed.js`:

```javascript
// Add more users
const users = await Promise.all([
  prisma.user.create({
    data: {
      username: 'newuser',
      email: 'newuser@example.com',
      // ... other fields
    },
  }),
  // ...
]);
```

## Environment Variables

Make sure your `.env` file has:
```env
DATABASE_URL=postgresql://username:password@localhost:5432/webrtc_db
```

For production or different databases, update the URL accordingly.

