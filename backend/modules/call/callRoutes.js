/**
 * Call Routes
 */
import { Router } from 'express';
import callController from './callController.js';
import { authenticate } from '../../middleware/authMiddleware.js';
import { asyncHandler } from '../../middleware/errorHandler.js';

const router = Router();

router.get('/history', authenticate, asyncHandler(callController.getCallHistory));
router.get('/ongoing', authenticate, asyncHandler(callController.getOngoingCalls));
router.get('/:callId', authenticate, asyncHandler(callController.getCallById));

export default router;

