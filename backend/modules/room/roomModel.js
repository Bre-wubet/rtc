/**
 * Room Model
 * Data validation and transformation for rooms
 */
import { sanitizeInput } from '../../utils/helpers.js';
import { ROOM_TYPE } from '../../utils/constants.js';

/**
 * Validate room data
 */
export const validateRoomData = (data) => {
  const errors = [];

  if (data.name && data.name.length > 100) {
    errors.push('Room name must be less than 100 characters');
  }

  if (data.type && !Object.values(ROOM_TYPE).includes(data.type)) {
    errors.push(`Room type must be one of: ${Object.values(ROOM_TYPE).join(', ')}`);
  }

  if (errors.length > 0) {
    throw new Error(errors.join(', '));
  }

  return {
    name: data.name ? sanitizeInput(data.name) : null,
    type: data.type || 'ONE_TO_ONE',
    isPrivate: data.isPrivate || false,
  };
};

/**
 * Transform room for response
 */
export const transformRoomResponse = (room) => {
  return {
    id: room.id,
    name: room.name,
    type: room.type,
    isPrivate: room.isPrivate,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
    participants: room.participants?.map((p) => ({
      id: p.id,
      userId: p.userId,
      role: p.role,
      joinedAt: p.joinedAt,
      muted: p.muted,
      videoOn: p.videoOn,
      audioOn: p.audioOn,
      user: p.user ? {
        id: p.user.id,
        username: p.user.username,
        avatarUrl: p.user.avatarUrl,
        status: p.user.status,
      } : null,
    })),
  };
};

export default {
  validateRoomData,
  transformRoomResponse,
};

