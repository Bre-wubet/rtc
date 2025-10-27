/**
 * WebRTC Utility Functions
 * Helper functions for SDP/ICE processing and WebRTC operations
 */

/**
 * Validate SDP offer/answer format
 * @param {Object} sdp - Session Description Protocol object
 * @returns {boolean} Is valid SDP
 */
export const isValidSDP = (sdp) => {
  if (!sdp) return false;
  
  const requiredFields = ['type', 'sdp'];
  return requiredFields.every((field) => sdp.hasOwnProperty(field));
};

/**
 * Validate ICE candidate
 * @param {Object} candidate - ICE candidate object
 * @returns {boolean} Is valid ICE candidate
 */
export const isValidIceCandidate = (candidate) => {
  if (!candidate) return false;
  
  const requiredFields = ['candidate', 'sdpMLineIndex', 'sdpMid'];
  return requiredFields.every((field) => candidate.hasOwnProperty(field));
};

/**
 * Extract connection quality from stats
 * @param {Object} stats - WebRTC stats
 * @returns {Object} Quality metrics
 */
export const extractConnectionQuality = (stats) => {
  const quality = {
    audio: null,
    video: null,
    overall: 'good',
  };

  // Extract bitrate, jitter, packet loss
  const audioStats = stats.filter((stat) => stat.type === 'inbound-rtp' && stat.kind === 'audio');
  const videoStats = stats.filter((stat) => stat.type === 'inbound-rtp' && stat.kind === 'video');

  if (audioStats.length > 0) {
    quality.audio = {
      bitrate: audioStats[0].bitrate || 0,
      jitter: audioStats[0].jitter || 0,
      packetLoss: audioStats[0].packetsLost || 0,
    };
  }

  if (videoStats.length > 0) {
    quality.video = {
      bitrate: videoStats[0].bitrate || 0,
      jitter: videoStats[0].jitter || 0,
      packetLoss: videoStats[0].packetsLost || 0,
      framesPerSecond: videoStats[0].framesPerSecond || 0,
    };
  }

  // Determine overall quality
  const audioQuality = quality.audio?.packetLoss < 5 ? 'good' : 'poor';
  const videoQuality = quality.video?.packetLoss < 5 ? 'good' : 'poor';
  quality.overall = audioQuality === 'good' && videoQuality === 'good' ? 'good' : 'poor';

  return quality;
};

/**
 * Generate a unique peer connection ID
 * @returns {string} Unique peer connection ID
 */
export const generatePeerConnectionId = () => {
  return `peer_${Date.now()}_${Math.random().toString(36).substring(7)}`;
};

/**
 * Create data channel configuration
 * @param {string} label - Data channel label
 * @param {boolean} ordered - Whether messages should be ordered
 * @returns {Object} Data channel configuration
 */
export const createDataChannelConfig = (label, ordered = true) => {
  return {
    label,
    ordered,
    maxRetransmits: 3,
    maxPacketLifeTime: 5000,
  };
};

/**
 * Parse RTC configuration from client
 * @param {Object} clientConfig - Client RTC configuration
 * @returns {Object} Parsed RTC configuration
 */
export const parseRTCConfig = (clientConfig) => {
  return {
    iceServers: clientConfig.iceServers || [],
    iceTransportPolicy: clientConfig.iceTransportPolicy || 'all',
    rtcpMuxPolicy: clientConfig.rtcpMuxPolicy || 'require',
  };
};

/**
 * Log WebRTC statistics
 * @param {RTCPeerConnection} pc - Peer connection
 * @param {string} userId - User ID
 * @param {Logger} logger - Logger instance
 */
export const logWebRTCStats = async (pc, userId, logger) => {
  try {
    const stats = await pc.getStats();
    
    stats.forEach((report) => {
      if (report.type === 'inbound-rtp' || report.type === 'outbound-rtp') {
        logger.debug(`WebRTC Stats for ${userId}:`, {
          type: report.type,
          kind: report.kind,
          bytesReceived: report.bytesReceived,
          bytesSent: report.bytesSent,
          packetsLost: report.packetsLost,
          jitter: report.jitter,
        });
      }
    });
  } catch (error) {
    logger.error('Error getting WebRTC stats:', error);
  }
};

export default {
  isValidSDP,
  isValidIceCandidate,
  extractConnectionQuality,
  generatePeerConnectionId,
  createDataChannelConfig,
  parseRTCConfig,
  logWebRTCStats,
};

