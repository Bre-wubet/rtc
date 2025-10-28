/**
 * Call Controller
 * REST API handlers for calls
 */
import callService from '../../services/callService.js';
import { sendSuccess, sendError } from '../../utils/response.js';

/**
 * Get call history
 */
export const getCallHistory = async (req, res) => {
  try {
    const { status, callType, limit, skip } = req.query;

    const calls = await callService.getUserCallHistory(req.userId, {
      status,
      callType,
      limit: limit ? parseInt(limit) : 50,
      skip: skip ? parseInt(skip) : 0,
    });

    return sendSuccess(res, calls, 'Call history retrieved successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Get ongoing calls
 */
export const getOngoingCalls = async (req, res) => {
  try {
    const calls = await callService.getOngoingCalls(req.userId);

    return sendSuccess(res, calls, 'Ongoing calls retrieved successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

/**
 * Get call by ID
 */
export const getCallById = async (req, res) => {
  try {
    const { callId } = req.params;
    const call = await callService.getCallById(callId);

    if (!call) {
      return sendError(res, 'Call not found', 404);
    }

    // Check if user is involved in the call
    if (call.initiatorId !== req.userId && call.receiverId !== req.userId) {
      return sendError(res, 'Unauthorized', 403);
    }

    return sendSuccess(res, call, 'Call retrieved successfully');
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

export default {
  getCallHistory,
  getOngoingCalls,
  getCallById,
};

