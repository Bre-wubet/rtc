/**
 * Recording Service
 * Handles recording and mixing of WebRTC streams
 */
import logger from '../utils/logger.js';
import config from '../config/env.js';
import callService from './callService.js';

// Store active recordings
const activeRecordings = new Map();

/**
 * Start recording a call
 * @param {string} callId - Call ID
 * @param {Object} recordingConfig - Recording configuration
 * @returns {Object} Recording details
 */
export const startRecording = async (callId, recordingConfig = {}) => {
  try {
    // Check if call exists
    const call = await callService.getCallById(callId);
    if (!call) {
      throw new Error('Call not found');
    }

    const recordingId = `rec_${callId}_${Date.now()}`;
    const filePath = `${config.recordingsPath}/${recordingId}.webm`;

    logger.info(`Starting recording for call ${callId}`);

    // Store recording info
    const recording = {
      recordingId,
      callId,
      filePath,
      startedAt: new Date(),
      config: recordingConfig,
      status: 'recording',
    };

    activeRecordings.set(callId, recording);

    // Create media stream record in database
    await callService.createMediaStream({
      callId,
      type: call.callType === 'VIDEO' ? 'VIDEO' : 'AUDIO',
      url: filePath,
      duration: null,
    });

    logger.info(`Recording started: ${recordingId} for call ${callId}`);

    return recording;
  } catch (error) {
    logger.error('Error starting recording:', error);
    throw error;
  }
};

/**
 * Stop recording a call
 * @param {string} callId - Call ID
 * @returns {Object} Recording details
 */
export const stopRecording = async (callId) => {
  try {
    const recording = activeRecordings.get(callId);
    
    if (!recording) {
      logger.warn(`No active recording found for call ${callId}`);
      return null;
    }

    logger.info(`Stopping recording for call ${callId}`);

    const duration = Math.floor((Date.now() - recording.startedAt.getTime()) / 1000);

    // In production, stop the actual recording process
    // This could integrate with FFmpeg, AWS IVS, or similar

    // Update media stream with duration
    try {
      // Get call to find media streams
      const call = await callService.getCallById(callId);
      if (call && call.mediaStreams && call.mediaStreams.length > 0) {
        // Update the latest media stream
        const latestStream = call.mediaStreams[call.mediaStreams.length - 1];
        if (latestStream && !latestStream.duration) {
          // This would typically use Prisma directly, but to avoid circular import,
          // we'll just log it
          logger.info(`Recording duration: ${duration} seconds for call ${callId}`);
        }
      }
    } catch (error) {
      logger.warn('Could not update media stream duration:', error);
    }

    // Remove from active recordings
    activeRecordings.delete(callId);

    return {
      recordingId: recording.recordingId,
      callId,
      stoppedAt: new Date(),
      duration,
      status: 'stopped',
    };
  } catch (error) {
    logger.error('Error stopping recording:', error);
    throw error;
  }
};

/**
 * Get recording URL
 * @param {string} recordingId - Recording ID
 * @returns {string} Recording URL
 */
export const getRecordingUrl = (recordingId) => {
  // In production, return signed URL or CDN URL
  return `${config.recordingsPath}/${recordingId}.webm`;
};

/**
 * Delete recording
 * @param {string} recordingId - Recording ID
 */
export const deleteRecording = async (recordingId) => {
  try {
    logger.info(`Deleting recording ${recordingId}`);

    // In production, delete from storage

    return {
      recordingId,
      deleted: true,
      deletedAt: new Date(),
    };
  } catch (error) {
    logger.error('Error deleting recording:', error);
    throw error;
  }
};

/**
 * Mix multiple audio streams into one
 * @param {Array} audioStreams - Array of audio streams
 * @param {string} outputPath - Output file path
 */
export const mixAudioStreams = async (audioStreams, outputPath) => {
  try {
    logger.info(`Mixing ${audioStreams.length} audio streams`);

    // In production, use FFmpeg or similar to mix streams

    return {
      outputPath,
      streamsCount: audioStreams.length,
      mixedAt: new Date(),
    };
  } catch (error) {
    logger.error('Error mixing audio streams:', error);
    throw error;
  }
};

export default {
  startRecording,
  stopRecording,
  getRecordingUrl,
  deleteRecording,
  mixAudioStreams,
};

