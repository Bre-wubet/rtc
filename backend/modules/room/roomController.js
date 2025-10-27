/**
 * Room Controller
 * REST API handlers for room management
 */
import roomService from './roomService.js';
import { sendSuccess, sendError } from '../../utils/response.js';

/**
 * Create room
 */
export const createRoom = async (req, res) => {
  try {
    const room = await roomService.createRoom(req.body, req.userId);
    return sendSuccess(res, room, 'Room created successfully', 201);
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Get room by ID
 */
export const getRoom = async (req, res) => {
  try {
    const { roomId } = req.params;
    const room = await roomService.getRoomById(roomId);

    if (!room) {
      return sendError(res, 'Room not found', 404);
    }

    return sendSuccess(res, room, 'Room retrieved successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Get user's rooms
 */
export const getMyRooms = async (req, res) => {
  try {
    const rooms = await roomService.getUserRooms(req.userId);
    return sendSuccess(res, rooms, 'Rooms retrieved successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Join room
 */
export const joinRoom = async (req, res) => {
  try {
    const { roomId } = req.params;
    const room = await roomService.joinRoom(roomId, req.userId);
    return sendSuccess(res, room, 'Joined room successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Leave room
 */
export const leaveRoom = async (req, res) => {
  try {
    const { roomId } = req.params;
    await roomService.leaveRoom(roomId, req.userId);
    return sendSuccess(res, null, 'Left room successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Delete room
 */
export const deleteRoom = async (req, res) => {
  try {
    const { roomId } = req.params;
    await roomService.deleteRoom(roomId, req.userId);
    return sendSuccess(res, null, 'Room deleted successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

export default {
  createRoom,
  getRoom,
  getMyRooms,
  joinRoom,
  leaveRoom,
  deleteRoom,
};

