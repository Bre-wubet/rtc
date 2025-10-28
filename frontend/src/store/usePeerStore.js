/**
 * Peer Store (Zustand)
 * Manages WebRTC peer connections and streams
 */
import { create } from 'zustand';
import { RTC_CONFIG } from '../utils/constants.js';

const usePeerStore = create((set, get) => ({
  // State
  localStream: null,
  remoteStreams: {},
  peers: {},
  currentRoom: null,
  isCallActive: false,
  callType: null, // 'VOICE' or 'VIDEO'
  isReconnecting: false,
  connectionQuality: 'good', // 'good' | 'fair' | 'poor'

  // Actions
  /**
   * Set local media stream
   */
  setLocalStream: (stream) => {
    set({ localStream: stream });
  },

  /**
   * Add remote peer stream
   */
  addRemoteStream: (userId, stream) => {
    set((state) => ({
      remoteStreams: { ...state.remoteStreams, [userId]: stream },
    }));
  },

  /**
   * Remove remote peer stream
   */
  removeRemoteStream: (userId) => {
    const { [userId]: removed, ...rest } = get().remoteStreams;
    set({ remoteStreams: rest });
  },

  /**
   * Add peer connection
   */
  addPeer: (userId, peerConnection) => {
    set((state) => ({
      peers: { ...state.peers, [userId]: peerConnection },
    }));
  },

  /**
   * Remove peer connection
   */
  removePeer: (userId) => {
    const { [userId]: peer } = get().peers;
    if (peer) {
      peer.close();
    }
    const { [userId]: removed, ...rest } = get().peers;
    set({ peers: rest });
  },

  /**
   * Create peer connection
   */
  createPeerConnection: (userId) => {
    const peerConnection = new RTCPeerConnection(RTC_CONFIG);
    
    // Add ICE candidate handler
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        get().emit?.('ice_candidate', {
          userId,
          candidate: event.candidate,
          roomId: get().currentRoom,
        });
      }
    };

    // Add stream handler
    peerConnection.ontrack = (event) => {
      const stream = event.streams[0];
      get().addRemoteStream(userId, stream);
    };

    // Connection state handling
    peerConnection.oniceconnectionstatechange = async () => {
      const state = peerConnection.iceConnectionState;
      if (state === 'disconnected' || state === 'failed') {
        set({ isReconnecting: true, connectionQuality: 'poor' });
      } else if (state === 'connected') {
        set({ isReconnecting: false, connectionQuality: 'good' });
      }
    };

    get().addPeer(userId, peerConnection);
    return peerConnection;
  },

  /**
   * Set current room
   */
  setCurrentRoom: (roomId) => {
    set({ currentRoom: roomId });
  },

  /**
   * Start call
   */
  startCall: (callType) => {
    set({ isCallActive: true, callType });
  },

  /**
   * End call
   */
  endCall: () => {
    // Close all peers
    Object.values(get().peers).forEach((peer) => peer.close());
    
    // Stop all streams
    if (get().localStream) {
      get().localStream.getTracks().forEach((track) => track.stop());
    }

    set({
      isCallActive: false,
      callType: null,
      localStream: null,
      remoteStreams: {},
      peers: {},
      isReconnecting: false,
      connectionQuality: 'good',
    });
  },

  /**
   * Clean up
   */
  cleanup: () => {
    get().endCall();
  },

  // Internal setters
  setConnectionQuality: (quality) => set({ connectionQuality: quality }),
  setReconnecting: (flag) => set({ isReconnecting: flag }),
}));

export default usePeerStore;

