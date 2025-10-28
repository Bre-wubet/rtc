# Seed Data Summary

## 📊 What Was Created

### ✅ Seed File Created
- **File**: `backend/prisma/seed.js`
- **Lines**: ~450 lines of comprehensive test data
- **Script**: `npm run db:seed`

## 📋 Data Generated

### 👥 Users (5)
- **alice** - Online, host in multiple rooms
- **bob** - Online, active participant  
- **charlie** - Offline, with unread messages
- **diana** - Away, group member
- **eve** - Busy, webinar attendee

**Default Password**: `password123` for all users

### 🏠 Rooms (4)
1. Private 1-to-1 chat (Alice ↔ Bob)
2. Group discussion room (Alice, Bob, Charlie)
3. Webinar room (ONE_TO_MANY broadcast)
4. Private 1-to-1 chat (Charlie ↔ Diana)

### 💬 Messages (10)
- Mix of read/unread messages
- Different message types (TEXT, SYSTEM)
- Distributed across multiple rooms

### 📞 Calls (4)
- 1 Completed video call (25 minutes)
- 1 Ongoing voice call
- 1 Missed call
- 1 Ongoing group video call

### 📊 Other Data
- 3 Presence records
- 2 MediaStream records
- 2 SMS logs

## 🚀 How to Use

### Run Seed Command
```bash
cd backend
npm run db:seed
```

### Expected Output
```
🌱 Starting database seed...
🗑️  Clearing existing data...
👥 Creating users...
✅ Created 5 users
📊 Creating presence records...
✅ Created 3 presence records
🏠 Creating rooms...
✅ Created 4 rooms
💬 Creating messages...
✅ Created 10 messages
📞 Creating call records...
✅ Created 4 call records
🎬 Creating media stream records...
✅ Created 2 media streams
📱 Creating SMS logs...
✅ Created 2 SMS logs

✅ Database seeded successfully!
```

## 🔑 Login Credentials

| Username | Password | Status |
|----------|----------|--------|
| alice | password123 | ONLINE |
| bob | password123 | ONLINE |
| charlie | password123 | OFFLINE |
| diana | password123 | AWAY |
| eve | password123 | BUSY |

## 📚 Documentation

Created comprehensive documentation:
- `SEED_DATA_README.md` - Complete seed data guide
- This file (`SEED_DATA_SUMMARY.md`) - Quick summary

## 🔄 Resetting Data

To start fresh:
```bash
npm run db:migrate reset
# This will reset and reseed automatically
```

Or manually:
```bash
npx prisma migrate reset
npm run db:seed
```

## ✅ Integration

The seed data integrates perfectly with:
- ✅ Authentication endpoints
- ✅ Room management
- ✅ Message system
- ✅ Call tracking
- ✅ Unread message counts
- ✅ Online presence
- ✅ Socket.IO events

## 🎯 Test Scenarios Covered

1. **User Search** - Search for "alice", "bob", etc.
2. **Get Online Contacts** - See who's online
3. **Unread Messages** - Charlie and Diana have unread messages
4. **Call History** - View past and ongoing calls
5. **Room Messages** - Read conversation history
6. **Multiple Room Types** - Test all topology types
7. **Read Receipts** - Some messages marked as read
8. **Different User Statuses** - Test ONLINE/OFFLINE/AWAY/BUSY

## 📝 Customization

To modify the seed data, edit:
```javascript
// backend/prisma/seed.js

// Add more users
const users = await Promise.all([
  // ... your user data
]);

// Add more rooms
const rooms = await Promise.all([
  // ... your room data
]);
```

## 🛠️ Prerequisites

Before running seed:
1. ✅ Database configured (`.env` file with `DATABASE_URL`)
2. ✅ Prisma client generated (`npm run db:generate`)
3. ✅ Migrations applied (`npm run db:migrate`)

## 📍 Next Steps

After seeding:
1. Test authentication: Login with `alice` / `password123`
2. Explore rooms: Get user's rooms via `/api/rooms/my`
3. Read messages: Get room messages
4. Check calls: View call history at `/api/calls/history`
5. Test search: Search for users via `/api/auth/search`

## 🔍 View Database

Use Prisma Studio to browse the data:
```bash
npm run db:studio
```

Opens at `http://localhost:5555`

