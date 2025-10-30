/**
 * Authentication Routes
 */
import { Router } from 'express';
import authController from './authController.js';
import { authenticate } from '../../middleware/authMiddleware.js';
import { asyncHandler } from '../../middleware/errorHandler.js';
import { uploadAvatar } from '../../utils/fileUpload.js';

const router = Router();

// Public routes
router.post('/register', asyncHandler(authController.register));
router.post('/login', asyncHandler(authController.login));

// Protected routes
router.get('/me', authenticate, asyncHandler(authController.getMe));
router.post('/logout', authenticate, asyncHandler(authController.logout));
router.patch('/profile', authenticate, asyncHandler(authController.updateProfile));
router.post('/change-password', authenticate, asyncHandler(authController.changePassword));
router.get('/search', authenticate, asyncHandler(authController.searchUsers));
router.get('/contacts', authenticate, asyncHandler(authController.getOnlineContacts));
router.post('/avatar', authenticate, uploadAvatar, asyncHandler(authController.uploadAvatar));

export default router;

