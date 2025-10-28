/**
 * Database Seed Data
 * Populates the database with sample data for development and testing
 */
import { PrismaClient } from '../generated/prisma/index.js';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const SALT_ROUNDS = 10;

// Hash password function
const hashPassword = async (password) => {
  return await bcrypt.hash(password, SALT_ROUNDS);
};

async function main() {
  console.log('🌱 Starting database seed...');

  // Clear existing data (in development only)
  console.log('🗑️  Clearing existing data...');
  await prisma.message.deleteMany();
  await prisma.mediaStream.deleteMany();
  await prisma.call.deleteMany();
  await prisma.roomParticipant.deleteMany();
  await prisma.room.deleteMany();
  await prisma.presence.deleteMany();
  await prisma.message.deleteMany();
  await prisma.user.deleteMany();

  // Create Users
  console.log('👥 Creating users...');
  const users = await Promise.all([
    prisma.user.create({
      data: {
        username: 'alice',
        email: 'alice@example.com',
        phoneNumber: '+1234567890',
        passwordHash: await hashPassword('password123'),
        avatarUrl: 'https://i.pravatar.cc/150?u=alice',
        status: 'ONLINE',
        lastSeen: new Date(),
      },
    }),
    prisma.user.create({
      data: {
        username: 'bob',
        email: 'bob@example.com',
        phoneNumber: '+1234567891',
        passwordHash: await hashPassword('password123'),
        avatarUrl: 'https://i.pravatar.cc/150?u=bob',
        status: 'ONLINE',
        lastSeen: new Date(),
      },
    }),
    prisma.user.create({
      data: {
        username: 'charlie',
        email: 'charlie@example.com',
        phoneNumber: '+1234567892',
        passwordHash: await hashPassword('password123'),
        avatarUrl: 'https://i.pravatar.cc/150?u=charlie',
        status: 'OFFLINE',
        lastSeen: new Date(Date.now() - 3600000), // 1 hour ago
      },
    }),
    prisma.user.create({
      data: {
        username: 'diana',
        email: 'diana@example.com',
        phoneNumber: '+1234567893',
        passwordHash: await hashPassword('password123'),
        avatarUrl: 'https://i.pravatar.cc/150?u=diana',
        status: 'AWAY',
        lastSeen: new Date(Date.now() - 1800000), // 30 minutes ago
      },
    }),
    prisma.user.create({
      data: {
        username: 'eve',
        email: 'eve@example.com',
        phoneNumber: '+1234567894',
        passwordHash: await hashPassword('password123'),
        avatarUrl: 'https://i.pravatar.cc/150?u=eve',
        status: 'BUSY',
        lastSeen: new Date(Date.now() - 600000), // 10 minutes ago
      },
    }),
  ]);

  console.log(`✅ Created ${users.length} users`);

  // Create Presence records
  console.log('📊 Creating presence records...');
  const presences = await Promise.all([
    prisma.presence.create({
      data: {
        userId: users[0].id,
        isOnline: true,
        lastActive: new Date(),
      },
    }),
    prisma.presence.create({
      data: {
        userId: users[1].id,
        isOnline: true,
        lastActive: new Date(),
      },
    }),
    prisma.presence.create({
      data: {
        userId: users[2].id,
        isOnline: false,
        lastActive: new Date(Date.now() - 3600000),
      },
    }),
  ]);

  console.log(`✅ Created ${presences.length} presence records`);

  // Create Rooms
  console.log('🏠 Creating rooms...');
  const rooms = await Promise.all([
    // 1-to-1 room between Alice and Bob
    prisma.room.create({
      data: {
        name: null,
        type: 'ONE_TO_ONE',
        isPrivate: true,
        participants: {
          create: [
            {
              userId: users[0].id,
              role: 'HOST',
              audioOn: true,
              videoOn: true,
              muted: false,
            },
            {
              userId: users[1].id,
              role: 'MEMBER',
              audioOn: true,
              videoOn: false,
              muted: false,
            },
          ],
        },
      },
    }),
    // Group room with multiple participants
    prisma.room.create({
      data: {
        name: 'Project Discussion',
        type: 'MANY_TO_MANY',
        isPrivate: false,
        participants: {
          create: [
            {
              userId: users[0].id,
              role: 'HOST',
              audioOn: true,
              videoOn: true,
              muted: false,
            },
            {
              userId: users[1].id,
              role: 'MEMBER',
              audioOn: true,
              videoOn: true,
              muted: false,
            },
            {
              userId: users[2].id,
              role: 'MEMBER',
              audioOn: false,
              videoOn: false,
              muted: true,
            },
          ],
        },
      },
    }),
    // Broadcast room (ONE_TO_MANY)
    prisma.room.create({
      data: {
        name: 'Webinar - Tech Trends 2024',
        type: 'ONE_TO_MANY',
        isPrivate: false,
        participants: {
          create: [
            {
              userId: users[0].id,
              role: 'HOST',
              audioOn: true,
              videoOn: true,
              muted: false,
            },
            {
              userId: users[1].id,
              role: 'GUEST',
              audioOn: false,
              videoOn: false,
              muted: true,
            },
            {
              userId: users[3].id,
              role: 'GUEST',
              audioOn: false,
              videoOn: false,
              muted: true,
            },
            {
              userId: users[4].id,
              role: 'GUEST',
              audioOn: false,
              videoOn: false,
              muted: true,
            },
          ],
        },
      },
    }),
    // Another 1-to-1 room between Charlie and Diana
    prisma.room.create({
      data: {
        name: null,
        type: 'ONE_TO_ONE',
        isPrivate: true,
        participants: {
          create: [
            {
              userId: users[2].id,
              role: 'HOST',
              audioOn: true,
              videoOn: true,
              muted: false,
            },
            {
              userId: users[3].id,
              role: 'MEMBER',
              audioOn: true,
              videoOn: true,
              muted: false,
            },
          ],
        },
      },
    }),
  ]);

  console.log(`✅ Created ${rooms.length} rooms`);

  // Create Messages
  console.log('💬 Creating messages...');
  const messages = await Promise.all([
    // Messages in room 0 (Alice and Bob)
    prisma.message.create({
      data: {
        content: 'Hey Bob, are you available for a quick call?',
        type: 'TEXT',
        senderId: users[0].id,
        roomId: rooms[0].id,
      },
    }),
    prisma.message.create({
      data: {
        content: 'Sure! Give me a few minutes.',
        type: 'TEXT',
        senderId: users[1].id,
        roomId: rooms[0].id,
      },
    }),
    prisma.message.create({
      data: {
        content: 'Perfect, let\'s catch up at 2 PM',
        type: 'TEXT',
        senderId: users[0].id,
        roomId: rooms[0].id
      },
    }),
    // Messages in room 1 (Group chat)
    prisma.message.create({
      data: {
        content: 'Welcome everyone to our project discussion!',
        type: 'TEXT',
        senderId: users[0].id,
        roomId: rooms[1].id,
      },
    }),
    prisma.message.create({
      data: {
        content: 'Thanks for organizing this.',
        type: 'TEXT',
        senderId: users[1].id,
        roomId: rooms[1].id,
      },
    }),
    prisma.message.create({
      data: {
        content: 'I have some great ideas to share.',
        type: 'TEXT',
        senderId: users[2].id,
        roomId: rooms[1].id,
      },
    }),
    // Messages in room 2 (Webinar)
    prisma.message.create({
      data: {
        content: 'Welcome to today\'s webinar on Tech Trends 2024!',
        type: 'SYSTEM',
        senderId: users[0].id,
        roomId: rooms[2].id,
      },
    }),
    prisma.message.create({
      data: {
        content: 'Great presentation!',
        type: 'TEXT',
        senderId: users[1].id,
        roomId: rooms[2].id,
      },
    }),
    // Messages in room 3 (Charlie and Diana)
    prisma.message.create({
      data: {
        content: 'Hi Diana, how are you doing?',
        type: 'TEXT',
        senderId: users[2].id,
        roomId: rooms[3].id,
      },
    }),
    prisma.message.create({
      data: {
        content: 'I\'m doing great, thanks for asking!',
        type: 'TEXT',
        senderId: users[3].id,
        roomId: rooms[3].id
      },
    }),
  ]);
  // Mark last message as read by Bob
await prisma.messageRead.create({
  data: {
    messageId: messages[2].id,
    userId: users[1].id,
    readAt: new Date(),
  },
});

  console.log(`✅ Created ${messages.length} messages`);

  // Create Calls
  console.log('📞 Creating call records...');
  const calls = await Promise.all([
    // Completed video call
    prisma.call.create({
      data: {
        callType: 'VIDEO',
        status: 'COMPLETED',
        initiatorId: users[0].id,
        receiverId: users[1].id,
        roomId: rooms[0].id,
        startedAt: new Date(Date.now() - 7200000), // 2 hours ago
        endedAt: new Date(Date.now() - 6900000), // 1 hour 55 minutes ago
        duration: 1500, // 25 minutes
      },
    }),
    // Ongoing voice call
    prisma.call.create({
      data: {
        callType: 'VOICE',
        status: 'ONGOING',
        initiatorId: users[2].id,
        receiverId: users[3].id,
        roomId: rooms[3].id,
        startedAt: new Date(Date.now() - 300000), // 5 minutes ago
      },
    }),
    // Missed call
    prisma.call.create({
      data: {
        callType: 'VIDEO',
        status: 'MISSED',
        initiatorId: users[0].id,
        receiverId: users[3].id,
        roomId: null,
        startedAt: new Date(Date.now() - 1800000), // 30 minutes ago
        endedAt: new Date(Date.now() - 1770000), // 29.5 minutes ago
        duration: 30,
      },
    }),
    // Group call in webinar
    prisma.call.create({
      data: {
        callType: 'VIDEO',
        status: 'ONGOING',
        initiatorId: users[0].id,
        receiverId: null,
        roomId: rooms[2].id,
        startedAt: new Date(Date.now() - 600000), // 10 minutes ago
      },
    }),
  ]);

  console.log(`✅ Created ${calls.length} call records`);

  // Create MediaStream for call
  console.log('🎬 Creating media stream records...');
  const mediaStreams = await Promise.all([
    prisma.mediaStream.create({
      data: {
        callId: calls[0].id,
        type: 'VIDEO',
        url: 'https://example.com/recordings/call_001.webm',
        duration: 1500,
      },
    }),
    prisma.mediaStream.create({
      data: {
        callId: calls[3].id,
        type: 'VIDEO',
        url: null, // Recording in progress
        duration: null,
      },
    }),
  ]);

  console.log(`✅ Created ${mediaStreams.length} media streams`);

  // Create SMS Logs
  console.log('📱 Creating SMS logs...');
  const smsLogs = await Promise.all([
    prisma.smsLog.create({
      data: {
        toNumber: '+1987654321',
        fromNumber: '+1234567890',
        message: 'You have a missed video call from Alice',
        status: 'DELIVERED',
        provider: 'twilio',
        userId: users[0].id,
      },
    }),
    prisma.smsLog.create({
      data: {
        toNumber: '+1987654321',
        fromNumber: '+1234567892',
        message: 'Bob is trying to reach you',
        status: 'SENT',
        provider: 'twilio',
        userId: users[1].id,
      },
    }),
  ]);

  console.log(`✅ Created ${smsLogs.length} SMS logs`);

  console.log('\n✅ Database seeded successfully!');
  console.log('\n📊 Summary:');
  console.log(`   - ${users.length} users created`);
  console.log(`   - ${presences.length} presence records`);
  console.log(`   - ${rooms.length} rooms created`);
  console.log(`   - ${messages.length} messages created`);
  console.log(`   - ${calls.length} calls created`);
  console.log(`   - ${mediaStreams.length} media streams created`);
  console.log(`   - ${smsLogs.length} SMS logs created`);
  console.log('\n🔑 Default credentials:');
  console.log('   Username: alice, bob, charlie, diana, eve');
  console.log('   Password: password123');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

