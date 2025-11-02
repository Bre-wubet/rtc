/**
 * Room Routes
 */
import { Router } from 'express';
import roomController from './roomController.js';
import { authenticate } from '../../middleware/authMiddleware.js';
import { asyncHandler } from '../../middleware/errorHandler.js';

const router = Router();

router.post('/', authenticate, asyncHandler(roomController.createRoom));
router.get('/my', authenticate, asyncHandler(roomController.getMyRooms));
router.post('/bulk-delete', authenticate, asyncHandler(roomController.bulkDeleteRooms));
router.get('/:roomId', authenticate, asyncHandler(roomController.getRoom));
router.patch('/:roomId', authenticate, asyncHandler(roomController.updateRoom));
router.delete('/:roomId', authenticate, asyncHandler(roomController.deleteRoom));
router.get('/:roomId/participants', authenticate, asyncHandler(roomController.getRoomParticipants));
router.post('/:roomId/participants', authenticate, asyncHandler(roomController.addParticipants));
router.delete('/:roomId/participants/:participantId', authenticate, asyncHandler(roomController.removeParticipant));
router.post('/:roomId/join', authenticate, asyncHandler(roomController.joinRoom));
router.post('/:roomId/leave', authenticate, asyncHandler(roomController.leaveRoom));
router.patch('/:roomId/participant/media', authenticate, asyncHandler(roomController.updateParticipantMedia));

export default router;

