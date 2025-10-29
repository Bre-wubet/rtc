/**
 * Communication Controller
 * Aggregated API endpoints for communication features
 */
import { getIceServers } from '../../config/turn.js';
import { sendSuccess, sendError } from '../../utils/response.js';

/**
 * Get ICE servers for WebRTC
 */
export const getIce = async (req, res) => {
  try {
    const iceServers = getIceServers(req.userId || 'guest');
    return sendSuccess(res, { iceServers }, 'ICE servers retrieved');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Webhook: call lifecycle event (placeholder for integrations)
 */
export const callWebhook = async (req, res) => {
  try {
    // TODO: verify signature, route event (call.started, call.ended, etc.)
    return sendSuccess(res, { received: true, event: req.body?.event }, 'Webhook received');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

export default {
  getIce,
  callWebhook,
};


