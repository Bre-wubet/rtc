/**
 * Peer Manager
 * Manages WebRTC peer connections and tracks
 */
import logger from '../../utils/logger.js';
import { generateId } from '../../utils/helpers.js';

// Store active peer connections
const peerConnections = new Map();

/**
 * Create a new peer connection entry
 * @param {string} userId - User ID
 * @param {string} roomId - Room ID
 * @param {Object} peerConfig - Peer configuration
 * @returns {string} Peer connection ID
 */
export const createPeerConnection = (userId, roomId, peerConfig = {}) => {
  const peerId = generateId();
  
  const peer = {
    id: peerId,
    userId,
    roomId,
    config: peerConfig,
    tracks: {
      audio: null,
      video: null,
    },
    connected: false,
    connectedAt: null,
    stats: null,
    createdAt: new Date(),
  };

  peerConnections.set(peerId, peer);
  
  logger.info(`Peer connection created: ${peerId} for user ${userId}`);
  
  return peerId;
};

/**
 * Get peer connection
 * @param {string} peerId - Peer connection ID
 * @returns {Object} Peer connection object
 */
export const getPeerConnection = (peerId) => {
  return peerConnections.get(peerId);
};

/**
 * Update peer connection state
 * @param {string} peerId - Peer connection ID
 * @param {Object} updates - Updates to apply
 */
export const updatePeerConnection = (peerId, updates) => {
  const peer = peerConnections.get(peerId);
  
  if (peer) {
    Object.assign(peer, updates);
    peerConnections.set(peerId, peer);
    
    logger.debug(`Peer connection updated: ${peerId}`, updates);
  }
};

/**
 * Set peer connection as connected
 * @param {string} peerId - Peer connection ID
 */
export const setPeerConnected = (peerId) => {
  const peer = peerConnections.get(peerId);
  
  if (peer) {
    peer.connected = true;
    peer.connectedAt = new Date();
    peerConnections.set(peerId, peer);
    
    logger.info(`Peer connection established: ${peerId}`);
  }
};

/**
 * Set peer connection track
 * @param {string} peerId - Peer connection ID
 * @param {string} type - Track type ('audio' or 'video')
 * @param {Object} track - Track object
 */
export const setPeerTrack = (peerId, type, track) => {
  const peer = peerConnections.get(peerId);
  
  if (peer) {
    peer.tracks[type] = track;
    peerConnections.set(peerId, peer);
    
    logger.debug(`Track added to peer ${peerId}: ${type}`);
  }
};

/**
 * Remove peer connection
 * @param {string} peerId - Peer connection ID
 */
export const removePeerConnection = (peerId) => {
  const peer = peerConnections.get(peerId);
  
  if (peer) {
    peerConnections.delete(peerId);
    
    logger.info(`Peer connection removed: ${peerId}`);
  }
};

/**
 * Get all peer connections for a user
 * @param {string} userId - User ID
 * @returns {Array} List of peer connections
 */
export const getUserPeerConnections = (userId) => {
  const userPeers = [];
  
  for (const [peerId, peer] of peerConnections.entries()) {
    if (peer.userId === userId) {
      userPeers.push(peer);
    }
  }
  
  return userPeers;
};

/**
 * Get all peer connections in a room
 * @param {string} roomId - Room ID
 * @returns {Array} List of peer connections
 */
export const getRoomPeerConnections = (roomId) => {
  const roomPeers = [];
  
  for (const [peerId, peer] of peerConnections.entries()) {
    if (peer.roomId === roomId) {
      roomPeers.push(peer);
    }
  }
  
  return roomPeers;
};

/**
 * Clean up old/stale peer connections
 * @param {number} maxAge - Maximum age in milliseconds
 */
export const cleanupStalePeers = (maxAge = 3600000) => {
  const now = Date.now();
  const stalePeers = [];
  
  for (const [peerId, peer] of peerConnections.entries()) {
    const age = now - peer.createdAt.getTime();
    
    if (age > maxAge) {
      stalePeers.push(peerId);
    }
  }
  
  stalePeers.forEach((peerId) => {
    peerConnections.delete(peerId);
    logger.info(`Cleaned up stale peer connection: ${peerId}`);
  });
  
  return stalePeers.length;
};

// Run cleanup every 30 minutes
setInterval(() => cleanupStalePeers(), 1800000);

export default {
  createPeerConnection,
  getPeerConnection,
  updatePeerConnection,
  setPeerConnected,
  setPeerTrack,
  removePeerConnection,
  getUserPeerConnections,
  getRoomPeerConnections,
  cleanupStalePeers,
};

