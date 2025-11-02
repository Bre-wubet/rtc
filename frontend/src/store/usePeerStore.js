/**
 * Peer Store (Zustand)
 * Manages WebRTC peer connections and streams
 */
import { create } from 'zustand';
import { RTC_CONFIG, SOCKET_EVENTS } from '../utils/constants.js';
import useSocketStore from './useSocketStore.js';

const usePeerStore = create((set, get) => ({
  // State
  localStream: null,
  remoteStreams: {},
  peers: {},
  pendingIceCandidates: {}, // { [userId]: [candidates] } - Queue ICE candidates until remote description is set
  currentRoom: null,
  isCallActive: false,
  callType: null, // 'VOICE' or 'VIDEO'
  isReconnecting: false,
  connectionQuality: 'good', // 'good' | 'fair' | 'poor'
  reconnectionAttempts: 0,
  maxReconnectionAttempts: 5,
  reconnectionDelay: 2000, // ms
  peerConnectionStats: {}, // Stats for each peer connection
  selectedDevices: {
    audioInput: null,
    audioOutput: null,
    videoInput: null,
  },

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
      try {
        // Close connection if not already closed
        if (peer.signalingState !== 'closed' && peer.iceConnectionState !== 'closed') {
          peer.close();
        }
      } catch (error) {
        console.error(`[usePeerStore] Error closing peer connection for ${userId}:`, error);
      }
    }
    const { [userId]: removed, ...rest } = get().peers;
    // Also remove remote stream and pending ICE candidates
    const { [userId]: removedStream, ...restStreams } = get().remoteStreams;
    const { [userId]: removedCandidates, ...restCandidates } = get().pendingIceCandidates || {};
    set({ 
      peers: rest, 
      remoteStreams: restStreams,
      pendingIceCandidates: restCandidates || {},
    });
  },
  
  /**
   * Queue ICE candidate to be processed later
   */
  queueIceCandidate: (userId, candidate) => {
    set((state) => {
      const existing = state.pendingIceCandidates?.[userId] || [];
      return {
        pendingIceCandidates: {
          ...(state.pendingIceCandidates || {}),
          [userId]: [...existing, candidate],
        },
      };
    });
  },
  
  /**
   * Clean up closed peer connections
   */
  cleanupClosedPeers: () => {
    const { peers } = get();
    const closedPeers = [];
    
    Object.entries(peers).forEach(([userId, peerConnection]) => {
      if (
        peerConnection.signalingState === 'closed' ||
        peerConnection.iceConnectionState === 'closed' ||
        peerConnection.connectionState === 'closed'
      ) {
        closedPeers.push(userId);
      }
    });
    
    if (closedPeers.length > 0) {
      closedPeers.forEach((userId) => {
        get().removePeer(userId);
      });
      console.log(`[usePeerStore] Cleaned up ${closedPeers.length} closed peer connections`);
    }
  },

  /**
   * Create peer connection
   */
  createPeerConnection: (userId) => {
    // Check if peer connection already exists
    const existingPeer = get().peers[userId];
    if (existingPeer) {
      // Check if connection is still valid
      if (existingPeer.connectionState !== 'closed' && 
          existingPeer.iceConnectionState !== 'closed' &&
          existingPeer.iceConnectionState !== 'failed') {
        console.log(`[usePeerStore] Reusing existing peer connection for ${userId}`);
        return existingPeer;
      } else {
        // Clean up invalid connection
        console.log(`[usePeerStore] Removing invalid peer connection for ${userId}`);
        existingPeer.close();
        const { [userId]: removed, ...rest } = get().peers;
        set({ peers: rest });
      }
    }
    
    console.log(`[usePeerStore] Creating new peer connection for ${userId}`);
    const peerConnection = new RTCPeerConnection(RTC_CONFIG);
    
    // Initialize pending ICE candidates queue for this peer
    set((state) => ({
      pendingIceCandidates: { ...state.pendingIceCandidates, [userId]: [] },
    }));
    
    // Add ICE candidate handler
    peerConnection.onicecandidate = (event) => {
      // event.candidate can be null when ICE gathering is complete
      // We should handle both cases: send candidates and notify when gathering is complete
      const { emit } = useSocketStore.getState();
      const roomId = get().currentRoom;
      
      if (event.candidate) {
        // Send actual ICE candidate
        try {
          emit(SOCKET_EVENTS.ICE_CANDIDATE, {
            userId,
            candidate: event.candidate,
            roomId,
          });
          console.debug(`[usePeerStore] ICE candidate sent for ${userId}`);
        } catch (error) {
          console.error(`[usePeerStore] Error emitting ICE candidate for ${userId}:`, error);
        }
      } else {
        // Null candidate indicates end of ICE gathering
        console.log(`[usePeerStore] ICE gathering complete for ${userId}`);
        // Optionally notify the server (though it's usually not necessary)
        // Some implementations send null candidates to indicate completion
      }
    };

    // Helper function to process pending ICE candidates
    const processPendingCandidates = async () => {
      const pending = get().pendingIceCandidates[userId] || [];
      if (pending.length === 0) return;

      const processed = [];
      for (const candidate of pending) {
        try {
          if (peerConnection.remoteDescription !== null && 
              peerConnection.signalingState !== 'closed') {
            await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
            console.debug(`[usePeerStore] Processed pending ICE candidate for ${userId}`);
          }
          // Mark as processed
          processed.push(candidate);
        } catch (err) {
          // If it's a duplicate or invalid candidate error, mark as processed anyway
          if (err.name === 'OperationError' || err.name === 'InvalidStateError') {
            processed.push(candidate);
          } else {
            console.warn(`[usePeerStore] Failed to process pending ICE candidate for ${userId}:`, err.message);
          }
        }
      }

      // Remove processed candidates
      if (processed.length > 0) {
        set((state) => {
          const remaining = (state.pendingIceCandidates[userId] || []).filter(
            (c) => !processed.includes(c)
          );
          return {
            pendingIceCandidates: {
              ...state.pendingIceCandidates,
              [userId]: remaining,
            },
          };
        });
      }
    };

    // Monitor for remote description being set
    const originalSetRemoteDescription = peerConnection.setRemoteDescription.bind(peerConnection);
    peerConnection.setRemoteDescription = async function(description) {
      const result = await originalSetRemoteDescription(description);
      // Process pending candidates after remote description is set
      setTimeout(() => processPendingCandidates(), 100);
      return result;
    };

    // Add stream handler - handle multiple tracks
    peerConnection.ontrack = (event) => {
      const stream = event.streams[0] || new MediaStream([event.track]);
      const existingRemoteStream = get().remoteStreams[userId];
      
      if (existingRemoteStream) {
        // Add track to existing stream if not already present
        const existingTrack = existingRemoteStream.getTracks().find(
          t => t.id === event.track.id
        );
        if (!existingTrack) {
          existingRemoteStream.addTrack(event.track);
          // Update state to trigger re-render
          set((state) => ({
            remoteStreams: { ...state.remoteStreams, [userId]: existingRemoteStream },
          }));
        }
      } else {
        // Create new stream entry
        get().addRemoteStream(userId, stream);
      }
      
      console.log(`[usePeerStore] Received ${event.track.kind} track from ${userId}`, {
        trackId: event.track.id,
        enabled: event.track.enabled,
        readyState: event.track.readyState,
      });
    };

    // Connection state handling
    peerConnection.oniceconnectionstatechange = async () => {
      const state = peerConnection.iceConnectionState;
      const connectionState = peerConnection.connectionState;
      
      console.log(`[usePeerStore] Connection state changed for ${userId}:`, {
        iceConnectionState: state,
        connectionState,
        signalingState: peerConnection.signalingState,
      });
      
      if (state === 'disconnected') {
        set({ isReconnecting: true, connectionQuality: 'fair' });
        // Wait a bit before attempting reconnection in case it's temporary
        setTimeout(() => {
          if (peerConnection.iceConnectionState === 'disconnected') {
            get().attemptReconnection(userId);
          }
        }, 2000);
      } else if (state === 'failed') {
        set({ isReconnecting: true, connectionQuality: 'poor' });
        get().attemptReconnection(userId);
      } else if (state === 'connected' || state === 'completed') {
        set({ 
          isReconnecting: false, 
          connectionQuality: 'good',
          reconnectionAttempts: 0 
        });
      } else if (state === 'checking') {
        // Connection is being established
        set({ isReconnecting: false });
      }
    };
    
    // Handle connection state changes
    peerConnection.onconnectionstatechange = () => {
      const connectionState = peerConnection.connectionState;
      console.log(`[usePeerStore] Peer connection state for ${userId}:`, connectionState);
      
      if (connectionState === 'failed') {
        set({ isReconnecting: true, connectionQuality: 'poor' });
        get().attemptReconnection(userId);
      } else if (connectionState === 'connected') {
        set({ isReconnecting: false, connectionQuality: 'good' });
      } else if (connectionState === 'disconnected') {
        set({ isReconnecting: true, connectionQuality: 'fair' });
      }
    };
    
    // Connection quality monitoring
    const statsInterval = setInterval(async () => {
      if (peerConnection.connectionState === 'connected') {
        try {
          const stats = await peerConnection.getStats();
          const statsObj = {};
          
          stats.forEach(report => {
            if (report.type === 'inbound-rtp' && report.kind === 'video') {
              statsObj.packetsLost = report.packetsLost;
              statsObj.packetsReceived = report.packetsReceived;
              statsObj.jitter = report.jitter;
              
              // Calculate packet loss percentage
              if (report.packetsReceived > 0) {
                const lossRate = report.packetsLost / (report.packetsLost + report.packetsReceived);
                statsObj.packetLossRate = lossRate;
                
                // Update connection quality based on packet loss
                let quality = 'good';
                if (lossRate > 0.1) quality = 'poor';
                else if (lossRate > 0.03) quality = 'fair';
                
                set({ connectionQuality: quality });
              }
            }
          });
          
          // Update stats for this peer
          set(state => ({
            peerConnectionStats: {
              ...state.peerConnectionStats,
              [userId]: statsObj
            }
          }));
        } catch (error) {
          console.error('Error getting connection stats:', error);
        }
      }
    }, 5000);
    
    // Clean up stats interval when peer is removed
    peerConnection.onclose = () => clearInterval(statsInterval);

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

  /**
   * Attempt to reconnect to a peer
   */
  attemptReconnection: async (userId) => {
    const attempts = get().reconnectionAttempts;
    const maxAttempts = get().maxReconnectionAttempts;
    
    if (attempts >= maxAttempts) {
      console.error(`Failed to reconnect to peer ${userId} after ${maxAttempts} attempts`);
      return;
    }
    
    set(state => ({ reconnectionAttempts: state.reconnectionAttempts + 1 }));
    
    // Wait before attempting reconnection
    await new Promise(resolve => setTimeout(resolve, get().reconnectionDelay));
    
    try {
      // Close existing connection
      const existingPeer = get().peers[userId];
      if (existingPeer) {
        existingPeer.close();
      }
      
      // Remove peer and create a new connection
      get().removePeer(userId);
      const peerConnection = get().createPeerConnection(userId);
      
      // Add local stream tracks
      if (get().localStream) {
        get().localStream.getTracks().forEach(track => {
          peerConnection.addTrack(track, get().localStream);
        });
      }
      
      // Create new offer
      const offer = await peerConnection.createOffer();
      await peerConnection.setLocalDescription(offer);
      
      // Send offer via socket
      const { emit } = useSocketStore.getState();
      emit('offer', {
        roomId: get().currentRoom,
        targetUserId: userId,
        offer,
      });
      
      console.log(`Reconnection attempt ${attempts + 1} to peer ${userId}`);
    } catch (error) {
      console.error('Error during reconnection attempt:', error);
      
      // Try again if under max attempts
      if (get().reconnectionAttempts < maxAttempts) {
        setTimeout(() => get().attemptReconnection(userId), get().reconnectionDelay);
      }
    }
  },
  
  /**
   * Switch audio input device
   */
  switchAudioInput: async (deviceId) => {
    try {
      if (!deviceId) return;
      
      // Get current constraints
      const constraints = { audio: { deviceId: { exact: deviceId } } };
      
      // If we have video enabled, maintain it
      if (get().callType === 'VIDEO' && get().localStream?.getVideoTracks().length > 0) {
        const videoTrack = get().localStream.getVideoTracks()[0];
        const videoConstraints = videoTrack.getConstraints();
        constraints.video = videoConstraints;
      }
      
      // Get new stream with selected device
      const newStream = await navigator.mediaDevices.getUserMedia(constraints);
      
      // Replace audio track in all peer connections
      const audioTrack = newStream.getAudioTracks()[0];
      
      if (get().localStream) {
        // Stop old audio tracks
        get().localStream.getAudioTracks().forEach(track => track.stop());
        
        // Replace track in local stream
        const videoTracks = get().localStream.getVideoTracks();
        const newLocalStream = new MediaStream([audioTrack, ...videoTracks]);
        set({ localStream: newLocalStream });
        
        // Replace track in all peer connections
        Object.values(get().peers).forEach(peer => {
          const senders = peer.getSenders();
          const audioSender = senders.find(sender => 
            sender.track && sender.track.kind === 'audio'
          );
          
          if (audioSender) {
            audioSender.replaceTrack(audioTrack);
          }
        });
      }
      
      // Update selected device
      set(state => ({
        selectedDevices: {
          ...state.selectedDevices,
          audioInput: deviceId
        }
      }));
    } catch (error) {
      console.error('Error switching audio input:', error);
    }
  },
  
  /**
   * Switch video input device
   */
  switchVideoInput: async (deviceId) => {
    try {
      if (!deviceId) return;
      
      // Get current constraints
      const constraints = { video: { deviceId: { exact: deviceId } } };
      
      // If we have audio enabled, maintain it
      if (get().localStream?.getAudioTracks().length > 0) {
        const audioTrack = get().localStream.getAudioTracks()[0];
        const audioConstraints = audioTrack.getConstraints();
        constraints.audio = audioConstraints;
      }
      
      // Get new stream with selected device
      const newStream = await navigator.mediaDevices.getUserMedia(constraints);
      
      // Replace video track in all peer connections
      const videoTrack = newStream.getVideoTracks()[0];
      
      if (get().localStream) {
        // Stop old video tracks
        get().localStream.getVideoTracks().forEach(track => track.stop());
        
        // Replace track in local stream
        const audioTracks = get().localStream.getAudioTracks();
        const newLocalStream = new MediaStream([...audioTracks, videoTrack]);
        set({ localStream: newLocalStream });
        
        // Replace track in all peer connections
        Object.values(get().peers).forEach(peer => {
          const senders = peer.getSenders();
          const videoSender = senders.find(sender => 
            sender.track && sender.track.kind === 'video'
          );
          
          if (videoSender) {
            videoSender.replaceTrack(videoTrack);
          }
        });
      }
      
      // Update selected device
      set(state => ({
        selectedDevices: {
          ...state.selectedDevices,
          videoInput: deviceId
        }
      }));
    } catch (error) {
      console.error('Error switching video input:', error);
    }
  },
  
  /**
   * Set audio output device
   */
  setAudioOutput: (deviceId) => {
    set(state => ({
      selectedDevices: {
        ...state.selectedDevices,
        audioOutput: deviceId
      }
    }));
  },
  
  // Internal setters
  setConnectionQuality: (quality) => set({ connectionQuality: quality }),
  setReconnecting: (flag) => set({ isReconnecting: flag }),
  setPeerStats: (userId, stats) => set(state => ({
    peerConnectionStats: {
      ...state.peerConnectionStats,
      [userId]: stats
    }
  })),
}));

export default usePeerStore;

