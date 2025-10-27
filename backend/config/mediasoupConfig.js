/**
 * Mediasoup Configuration
 * SFU (Selective Forwarding Unit) for advanced WebRTC topologies
 * Optional: Use for improved scalability in large multi-party calls
 */
import config from './env.js';

export const mediasoupConfig = {
  // Worker settings
  worker: {
    rtcMinPort: 40000,
    rtcMaxPort: 49999,
    logLevel: 'warn',
    logTags: ['info', 'ice', 'dtls', 'rtp', 'srtp', 'rtcp'],
  },

  // Router settings
  router: {
    mediaCodecs: [
      {
        kind: 'audio',
        mimeType: 'audio/opus',
        clockRate: 48000,
        channels: 2,
      },
      {
        kind: 'video',
        mimeType: 'video/VP8',
        clockRate: 90000,
      },
      {
        kind: 'video',
        mimeType: 'video/VP9',
        clockRate: 90000,
      },
      {
        kind: 'video',
        mimeType: 'video/H264',
        clockRate: 90000,
        parameters: {
          'level-asymmetry-allowed': 1,
          'packetization-mode': 1,
        },
      },
    ],
  },

  // WebRtcServer settings
  webRtcServer: {
    listenInfos: [
      {
        protocol: 'udp',
        ip: '0.0.0.0',
        announcedIp: null,
        port: 4444,
      },
    ],
  },

  // Transport settings
  transport: {
    initialAvailableOutgoingBitrate: 600000,
    minimumAvailableOutgoingBitrate: 300000,
    maxSctpMessageSize: 262144,
  },
};

export default mediasoupConfig;

