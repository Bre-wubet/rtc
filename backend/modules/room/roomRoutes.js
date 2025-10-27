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
router.get('/:roomId', authenticate, asyncHandler(roomController.getRoom));
router.post('/:roomId/join', authenticate, asyncHandler(roomController.joinRoom));
router.post('/:roomId/leave', authenticate, asyncHandler(roomController.leaveRoom));
router.delete('/:roomId', authenticate, asyncHandler(roomController.deleteRoom));

export default router;

