/**
 * Message Routes
 */
import { Router } from 'express';
import messageController from './messagecontroller.js';
import { authenticate } from '../../middleware/authMiddleware.js';
import { asyncHandler } from '../../middleware/errorHandler.js';

const router = Router();

router.post('/', authenticate, asyncHandler(messageController.sendMessage));
router.get('/room/:roomId', authenticate, asyncHandler(messageController.getMessages));
router.patch('/:messageId/read', authenticate, asyncHandler(messageController.markAsRead));
router.delete('/:messageId', authenticate, asyncHandler(messageController.deleteMessage));

export default router;

