/**
 * Message Routes
 */
import { Router } from 'express';
import messageController from './messagecontroller.js';
import { authenticate } from '../../middleware/authMiddleware.js';
import { asyncHandler } from '../../middleware/errorHandler.js';
import { uploadMessageMedia } from '../../utils/fileUpload.js';

const router = Router();

router.post('/', authenticate, asyncHandler(messageController.sendMessage));
router.post('/upload', authenticate, uploadMessageMedia, asyncHandler(messageController.uploadMedia));
router.get('/room/:roomId', authenticate, asyncHandler(messageController.getMessages));
router.get('/room/:roomId/unread', authenticate, asyncHandler(messageController.getUnreadMessages));
router.get('/unread/count', authenticate, asyncHandler(messageController.getUnreadCount));
router.patch('/room/:roomId/read-all', authenticate, asyncHandler(messageController.markRoomAsRead));
router.patch('/:messageId/read', authenticate, asyncHandler(messageController.markAsRead));
router.delete('/:messageId', authenticate, asyncHandler(messageController.deleteMessage));

export default router;

