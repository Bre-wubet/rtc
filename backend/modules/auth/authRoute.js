/**
 * Authentication Routes
 */
import { Router } from 'express';
import authController from './authController.js';
import { authenticate } from '../../middleware/authMiddleware.js';
import { asyncHandler } from '../../middleware/errorHandler.js';

const router = Router();

router.post('/register', asyncHandler(authController.register));
router.post('/login', asyncHandler(authController.login));
router.get('/me', authenticate, asyncHandler(authController.getMe));
router.patch('/profile', authenticate, asyncHandler(authController.updateProfile));

export default router;

