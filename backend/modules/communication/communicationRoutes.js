/**
 * Communication Routes
 */
import { Router } from 'express';
import communicationController from './communicationController.js';
import { authenticate } from '../../middleware/authMiddleware.js';
import { asyncHandler } from '../../middleware/errorHandler.js';

const router = Router();

// ICE servers for clients
router.get('/ice', authenticate, asyncHandler(communicationController.getIce));

// Webhooks for integrations (optional auth/signing can be added)
router.post('/webhooks/call', asyncHandler(communicationController.callWebhook));

export default router;


