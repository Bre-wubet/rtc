/**
 * Room Management Handlers
 * Handles room creation, joining, and leaving
 */
import prisma from '../../config/db.js';
import logger from '../../utils/logger.js';
import SocketEvents from './events.js';

/**
 * Setup room management handlers
 */
export const setupRoomHandlers = (io, socket) => {
  /**
   * Remove a participant from a room
   */
  socket.on(SocketEvents.REMOVE_PARTICIPANT, async (data) => {
    try {
      const { roomId, userId } = data;
      
      if (!roomId || !userId) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'Room ID and user ID are required',
        });
      }
      
      // Check if room exists
      const room = await prisma.room.findUnique({
        where: { id: roomId },
        include: {
          participants: true,
        },
      });
      
      if (!room) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'Room not found',
        });
      }
      
      // Check if the requester is a host or the user themselves
      const requesterParticipant = room.participants.find(
        p => p.userId === socket.userId
      );
      
      if (!requesterParticipant) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'You are not a participant in this room',
        });
      }
      
      const isHost = requesterParticipant.role === 'HOST';
      const isSelf = socket.userId === userId;
      
      if (!isHost && !isSelf) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'You must be a host or removing yourself to remove a participant',
        });
      }
      
      // Check if the user to remove is a participant
      const participantToRemove = room.participants.find(
        p => p.userId === userId
      );
      
      if (!participantToRemove) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'User is not a participant in this room',
        });
      }
      
      // Update the participant record with leftAt timestamp
      await prisma.roomParticipant.update({
        where: {
          id: participantToRemove.id,
        },
        data: {
          leftAt: new Date(),
        },
      });
      
      // Get user details for the notification
      const removedUser = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          username: true,
        },
      });
      
      // Notify all participants in the room
      io.to(roomId).emit(SocketEvents.PARTICIPANT_REMOVED, {
        roomId,
        removedBy: socket.user.username,
        removedUser: {
          id: removedUser.id,
          username: removedUser.username,
        },
      });
      
      // Remove the user from the Socket.IO room
      const socketsInRoom = await io.in(roomId).fetchSockets();
      const participantSocket = socketsInRoom.find(s => s.userId === userId);
      
      if (participantSocket) {
        participantSocket.leave(roomId);
        
        // Notify the removed participant
        participantSocket.emit(SocketEvents.ROOM_LEFT, {
          roomId,
          removedBy: isSelf ? 'self' : socket.user.username,
        });
      }
      
      logger.info(`Removed participant ${removedUser.username} from room ${roomId}`);
      
      // Return success to the requester
      socket.emit(SocketEvents.PARTICIPANT_REMOVED_SUCCESS, {
        roomId,
        userId,
      });
    } catch (error) {
      logger.error('Error removing participant:', error);
      socket.emit(SocketEvents.ROOM_ERROR, {
        message: 'Failed to remove participant',
        error: error.message,
      });
    }
  });
  
  /**
   * Update room details
   */
  socket.on(SocketEvents.UPDATE_ROOM, async (data) => {
    try {
      const { roomId, name, description, avatar } = data;
      
      if (!roomId) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'Room ID is required',
        });
      }
      
      // Check if at least one field to update is provided
      if (!name && !description && !avatar) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'At least one field to update is required',
        });
      }
      
      // Check if room exists
      const room = await prisma.room.findUnique({
        where: { id: roomId },
        include: {
          participants: true,
        },
      });
      
      if (!room) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'Room not found',
        });
      }
      
      // Check if the requester is a host
      const requesterParticipant = room.participants.find(
        p => p.userId === socket.userId
      );
      
      if (!requesterParticipant) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'You are not a participant in this room',
        });
      }
      
      const isHost = requesterParticipant.role === 'HOST';
      
      if (!isHost) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'Only hosts can update room details',
        });
      }
      
      // Prepare update data
      const updateData = {};
      if (name) updateData.name = name;
      if (description) updateData.description = description;
      if (avatar) updateData.avatar = avatar;
      
      // Update the room
      const updatedRoom = await prisma.room.update({
        where: { id: roomId },
        data: updateData,
        include: {
          participants: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                },
              },
            },
          },
        },
      });
      
      // Format the room data for response
      const formattedRoom = {
        id: updatedRoom.id,
        name: updatedRoom.name,
        description: updatedRoom.description,
        avatar: updatedRoom.avatar,
        type: updatedRoom.type,
        createdAt: updatedRoom.createdAt,
        updatedAt: updatedRoom.updatedAt,
        participants: updatedRoom.participants.map(p => ({
          id: p.user.id,
          username: p.user.username,
          role: p.role,
          joinedAt: p.joinedAt,
          leftAt: p.leftAt,
        })),
      };
      
      // Notify all participants in the room
      io.to(roomId).emit(SocketEvents.ROOM_UPDATED, {
        room: formattedRoom,
        updatedBy: socket.user.username,
      });
      
      logger.info(`Room ${roomId} updated by ${socket.user.username}`);
      
    } catch (error) {
      logger.error('Error updating room:', error);
      socket.emit(SocketEvents.ROOM_ERROR, {
        message: 'Failed to update room',
        error: error.message,
      });
    }
  });
  
  /**
   * Get room details
   */
  socket.on(SocketEvents.GET_ROOM_DETAILS, async (data) => {
    try {
      const { roomId } = data;
      
      if (!roomId) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'Room ID is required',
        });
      }
      
      // Check if room exists
      const room = await prisma.room.findUnique({
        where: { id: roomId },
        include: {
          participants: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                  avatar: true,
                },
              },
            },
          },
          messages: {
            orderBy: {
              createdAt: 'desc',
            },
            take: 20,
            include: {
              sender: {
                select: {
                  id: true,
                  username: true,
                  avatar: true,
                },
              },
              reads: {
                include: {
                  user: {
                    select: {
                      id: true,
                      username: true,
                    },
                  },
                },
              },
            },
          },
        },
      });
      
      if (!room) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'Room not found',
        });
      }
      
      // Check if the requester is a participant
      const requesterParticipant = room.participants.find(
        p => p.userId === socket.userId
      );
      
      if (!requesterParticipant) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'You are not a participant in this room',
        });
      }
      
      // Format the room data for response
      const formattedRoom = {
        id: room.id,
        name: room.name,
        description: room.description,
        avatar: room.avatar,
        type: room.type,
        createdAt: room.createdAt,
        updatedAt: room.updatedAt,
        participants: room.participants.map(p => ({
          id: p.user.id,
          username: p.user.username,
          avatar: p.user.avatar,
          role: p.role,
          joinedAt: p.joinedAt,
          leftAt: p.leftAt,
        })),
        messages: room.messages.map(m => ({
          id: m.id,
          content: m.content,
          contentType: m.contentType,
          sender: {
            id: m.sender.id,
            username: m.sender.username,
            avatar: m.sender.avatar,
          },
          createdAt: m.createdAt,
          updatedAt: m.updatedAt,
          reads: m.reads.map(r => ({
            userId: r.user.id,
            username: r.user.username,
            readAt: r.readAt,
          })),
        })),
      };
      
      // Send room details to the requester
      socket.emit(SocketEvents.ROOM_DETAILS, {
        room: formattedRoom,
      });
      
      logger.info(`Room details for ${roomId} sent to ${socket.user.username}`);
      
    } catch (error) {
      logger.error('Error getting room details:', error);
      socket.emit(SocketEvents.ROOM_ERROR, {
        message: 'Failed to get room details',
        error: error.message,
      });
    }
  });
  
  /**
   * Add participants to a room
   */
  socket.on(SocketEvents.ADD_PARTICIPANTS, async (data) => {
    try {
      const { roomId, participantIds } = data;
      
      if (!roomId || !participantIds || !participantIds.length) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'Room ID and participant IDs are required',
        });
      }
      
      // Check if room exists and user is a participant with HOST role
      const room = await prisma.room.findUnique({
        where: { id: roomId },
        include: {
          participants: {
            where: {
              userId: socket.userId,
              role: 'HOST',
            },
          },
        },
      });
      
      if (!room) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'Room not found',
        });
      }
      
      if (room.participants.length === 0) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'You must be a host to add participants',
        });
      }
      
      // Check if room is a group chat
      if (room.type !== 'MANY_TO_MANY' && room.type !== 'ONE_TO_MANY') {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'Only group chats can have participants added',
        });
      }
      
      // Add participants to the room
      const newParticipants = [];
      
      for (const userId of participantIds) {
        // Check if user is already a participant
        const existingParticipant = await prisma.roomParticipant.findFirst({
          where: {
            roomId,
            userId,
          },
        });
        
        if (!existingParticipant) {
          const participant = await prisma.roomParticipant.create({
            data: {
              roomId,
              userId,
              role: 'MEMBER',
            },
            include: {
              user: true,
            },
          });
          
          newParticipants.push(participant);
        }
      }
      
      // Notify existing participants in the room
      io.to(roomId).emit(SocketEvents.PARTICIPANTS_ADDED, {
        roomId,
        addedBy: socket.user.username,
        participants: newParticipants.map(p => ({
          id: p.user.id,
          username: p.user.username,
          role: p.role,
        })),
      });
      
      // Send invitation notifications to newly added participants
      const roomData = await prisma.room.findUnique({
        where: { id: roomId },
        select: { id: true, name: true, type: true, description: true },
      });
      
      for (const newParticipant of newParticipants) {
        const userRoom = `user:${newParticipant.userId}`;
        io.to(userRoom).emit(SocketEvents.ROOM_INVITATION, {
          room: roomData,
          invitedBy: {
            id: socket.user.id,
            username: socket.user.username,
            avatarUrl: socket.user.avatarUrl,
          },
        });
      }
      
      logger.info(`Added ${newParticipants.length} participants to room ${roomId}`);
      
      // Return success to the requester
      socket.emit(SocketEvents.PARTICIPANTS_ADDED_SUCCESS, {
        roomId,
        count: newParticipants.length,
      });
    } catch (error) {
      logger.error('Error adding participants:', error);
      socket.emit(SocketEvents.ROOM_ERROR, {
        message: 'Failed to add participants',
        error: error.message,
      });
    }
  });

  /**
   * Create a new room
   */
  socket.on(SocketEvents.CREATE_ROOM, async (data) => {
    try {
      const { name, type, isPrivate, participantIds, description, avatar } = data;
      
      if (!name || !type) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'Room name and type are required',
        });
      }
      
      // Validate room type
      const validRoomTypes = ['ONE_TO_ONE', 'ONE_TO_MANY', 'MANY_TO_ONE', 'MANY_TO_MANY'];
      const normalizedType = type.toUpperCase();
      
      if (!validRoomTypes.includes(normalizedType)) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'Invalid room type. Must be one of: ONE_TO_ONE, ONE_TO_MANY, MANY_TO_ONE, MANY_TO_MANY',
        });
      }
      
      // For group chats, ensure there are participants
      if ((normalizedType === 'MANY_TO_MANY' || normalizedType === 'ONE_TO_MANY') && 
          (!participantIds || participantIds.length === 0)) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'Group chats require at least one participant besides the creator',
        });
      }

      // Create room in database
      const room = await prisma.room.create({
        data: {
          name,
          type: normalizedType,
          isPrivate: isPrivate || false,
          description,
          avatar,
          participants: {
            create: [
              {
                userId: socket.userId,
                role: 'HOST',
              },
              // Add other participants if provided
              ...(participantIds || []).map((userId) => ({
                userId,
                role: 'MEMBER',
              })),
            ],
          },
        },
        include: {
          participants: {
            include: {
              user: true,
            },
          },
        },
      });

      // Join Socket.IO room
      socket.join(room.id);

      // Notify creator
      socket.emit(SocketEvents.CREATE_ROOM, { room });

      // Send invitation notifications to invited participants (not the creator)
      if (participantIds && participantIds.length > 0) {
        for (const invitedUserId of participantIds) {
          if (invitedUserId !== socket.userId) {
            const userRoom = `user:${invitedUserId}`;
            io.to(userRoom).emit(SocketEvents.ROOM_INVITATION, {
              room: {
                id: room.id,
                name: room.name,
                type: room.type,
                description: room.description,
              },
              invitedBy: {
                id: socket.user.id,
                username: socket.user.username,
                avatarUrl: socket.user.avatarUrl,
              },
            });
          }
        }
      }

      logger.info(`Room created: ${room.id} by ${socket.user.username}`);
    } catch (error) {
      logger.error('Error creating room:', error);
      socket.emit(SocketEvents.ROOM_ERROR, {
        message: 'Failed to create room',
        error: error.message,
      });
    }
  });

  /**
   * Join an existing room
   */
  socket.on(SocketEvents.JOIN_ROOM, async (data) => {
    try {
      const { roomId } = data;

      if (!roomId) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'Room ID is required',
        });
      }

      // Check if room exists
      const room = await prisma.room.findUnique({
        where: { id: roomId },
        include: {
          participants: {
            include: {
              user: true,
            },
          },
        },
      });

      if (!room) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'Room not found',
        });
      }

      // Check if user is already a participant
      let participant = room.participants.find((p) => p.userId === socket.userId);

      if (!participant) {
        // Add user as participant
        participant = await prisma.roomParticipant.create({
          data: {
            userId: socket.userId,
            roomId: room.id,
            role: 'MEMBER',
            joinedAt: new Date(),
            leftAt: null,
          },
          include: { user: true },
        });
      } else if (participant.leftAt) {
        // Rejoin: clear leftAt and refresh joinedAt
        participant = await prisma.roomParticipant.update({
          where: { id: participant.id },
          data: { leftAt: null, joinedAt: new Date() },
          include: { user: true },
        });
      }

      // If already in socket.io room (idempotent), skip join
      const alreadyInRoom = socket.rooms.has(roomId);
      if (!alreadyInRoom) {
        socket.join(roomId);
      }

      // Update room with new participant
      const updatedRoom = await prisma.room.findUnique({
        where: { id: roomId },
        include: {
          participants: {
            include: {
              user: true,
            },
          },
        },
      });

      // Notify user
      socket.emit(SocketEvents.ROOM_JOINED, {
        room: updatedRoom,
        joinedBy: socket.user,
      });

      // Notify other participants only on first socket join to avoid duplicate joins per user
      if (!alreadyInRoom) {
        // Notify all participants that someone joined
        socket.to(roomId).emit(SocketEvents.PARTICIPANT_JOINED, {
          participant,
          room: updatedRoom,
        });

        // Check if this was accepting an invitation (user was invited but hadn't joined yet)
        // Notify room creator/host if this was an invite acceptance
        const hostParticipant = updatedRoom.participants.find(p => p.role === 'HOST');
        if (hostParticipant && hostParticipant.userId !== socket.userId) {
          const hostRoom = `user:${hostParticipant.userId}`;
          io.to(hostRoom).emit(SocketEvents.ROOM_INVITATION_ACCEPTED, {
            roomId,
            room: updatedRoom,
            acceptedBy: {
              id: socket.user.id,
              username: socket.user.username,
              avatarUrl: socket.user.avatarUrl,
            },
          });
        }
      }

      logger.info(`User ${socket.user.username} joined room ${roomId}`);
    } catch (error) {
      logger.error('Error joining room:', error);
      socket.emit(SocketEvents.ROOM_ERROR, {
        message: 'Failed to join room',
        error: error.message,
      });
    }
  });

  /**
   * Leave a room
   */
  socket.on(SocketEvents.LEAVE_ROOM, async (data) => {
    try {
      const { roomId } = data;

      if (!roomId) {
        return socket.emit(SocketEvents.ROOM_ERROR, {
          message: 'Room ID is required',
        });
      }

      // Leave this socket from the room
      const wasInRoom = socket.rooms.has(roomId);
      if (wasInRoom) {
        socket.leave(roomId);
      }

      // After leaving, check if the user still has any sockets in the room
      const socketsInRoom = await io.in(roomId).fetchSockets();
      const userStillInRoom = socketsInRoom.some((s) => s.userId === socket.userId);

      if (!userStillInRoom) {
        // Mark participant left only when user has no remaining sockets in the room
        const participant = await prisma.roomParticipant.findFirst({
          where: { roomId, userId: socket.userId },
        });
        if (participant && !participant.leftAt) {
          await prisma.roomParticipant.update({
            where: { id: participant.id },
            data: { leftAt: new Date() },
          });
        }

        // Notify others that this user left the room entirely
        socket.to(roomId).emit(SocketEvents.PARTICIPANT_LEFT, {
          userId: socket.userId,
          username: socket.user.username,
          roomId,
        });
      }

      // Notify this socket
      socket.emit(SocketEvents.ROOM_LEFT, { roomId });

      logger.info(`User ${socket.user.username} left room ${roomId}`);
    } catch (error) {
      logger.error('Error leaving room:', error);
      socket.emit(SocketEvents.ROOM_ERROR, {
        message: 'Failed to leave room',
        error: error.message,
      });
    }
  });
};

export default {
  setupRoomHandlers,
};

