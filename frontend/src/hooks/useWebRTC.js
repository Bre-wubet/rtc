/**
 * useWebRTC Hook
 * Manages WebRTC peer connections and signaling
 */
import { useCallback, useEffect } from 'react';
import usePeerStore from '../store/usePeerStore.js';
import useSocketStore from '../store/useSocketStore.js';
import useMediaStore from '../store/useMediaStore.js';
import { SOCKET_EVENTS, RTC_CONFIG } from '../utils/constants.js';

export const useWebRTC = (roomId) => {
  const {
    localStream,
    peers,
    addPeer,
    removePeer,
    addRemoteStream,
    removeRemoteStream,
    createPeerConnection,
    setLocalStream,
  } = usePeerStore();
  const { emit, on, off } = useSocketStore();
  const { audioOn, videoOn } = useMediaStore();

  // Handle incoming offer
  const handleOffer = useCallback(
    async (data) => {
      const peerUserId = data?.userId || data?.from || data?.senderId;
      const { offer } = data;
      
      try {
        if (!peerUserId) throw new Error('Missing peer user id in OFFER');
        
        // Check if we already have a connection for this user
        if (peers[peerUserId]) {
          const existingPeer = peers[peerUserId];
          // If connection is already established or in progress, ignore duplicate offer
          if (existingPeer.signalingState !== 'closed' && 
              (existingPeer.signalingState === 'have-remote-offer' || 
               existingPeer.signalingState === 'stable')) {
            console.log(`[useWebRTC] Already handling offer for ${peerUserId}, ignoring duplicate`);
            return;
          }
        }
        
        const peerConnection = createPeerConnection(peerUserId);
        
        // CRITICAL: Add local stream tracks BEFORE setting remote description
        // This ensures our audio/video is included in the answer
        if (localStream) {
          localStream.getTracks().forEach((track) => {
            // Check if track is not already added
            const existingSender = peerConnection.getSenders().find(
              sender => sender.track && sender.track.id === track.id
            );
            if (!existingSender) {
              peerConnection.addTrack(track, localStream);
              console.log(`[useWebRTC] Added ${track.kind} track to peer connection for ${peerUserId}`);
            }
          });
        } else {
          console.warn(`[useWebRTC] No local stream available when answering offer from ${peerUserId}`);
        }
        
        // Set remote description
        await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));

        // Create answer
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);

        // Send answer
        emit(SOCKET_EVENTS.ANSWER, {
          roomId,
          targetUserId: peerUserId,
          answer,
        });
      } catch (error) {
        console.error('Error handling offer:', error);
      }
    },
    [createPeerConnection, emit, roomId, peers, localStream]
  );

  // Handle incoming answer
  const handleAnswer = useCallback(
    async (data) => {
      const peerUserId = data?.userId || data?.from || data?.senderId;
      const { answer } = data;
      const peerConnection = peers[peerUserId];

      if (peerConnection) {
        try {
          await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
        } catch (error) {
          console.error('Error handling answer:', error);
        }
      }
    },
    [peers]
  );

  // Handle ICE candidates
  const handleIceCandidate = useCallback(
    (data) => {
      const peerUserId = data?.userId || data?.from || data?.senderId;
      const { candidate } = data;
      const peerConnection = peers[peerUserId];

      if (peerConnection) {
        try {
          peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (error) {
          console.error('Error adding ICE candidate:', error);
        }
      }
    },
    [peers]
  );

  // Listen for WebRTC events
  useEffect(() => {
    on(SOCKET_EVENTS.OFFER, handleOffer);
    on(SOCKET_EVENTS.ANSWER, handleAnswer);
    on(SOCKET_EVENTS.ICE_CANDIDATE, handleIceCandidate);

    return () => {
      off(SOCKET_EVENTS.OFFER, handleOffer);
      off(SOCKET_EVENTS.ANSWER, handleAnswer);
      off(SOCKET_EVENTS.ICE_CANDIDATE, handleIceCandidate);
    };
  }, [on, off, handleOffer, handleAnswer, handleIceCandidate]);

  // Send offer to a peer
  const sendOffer = useCallback(
    async (targetUserId) => {
      try {
        // Check if peer connection already exists
        if (peers[targetUserId]) {
          const existingPeer = peers[targetUserId];
          // Check if connection is already in progress
          if (existingPeer.signalingState !== 'closed' && 
              existingPeer.iceConnectionState !== 'closed') {
            console.log(`[useWebRTC] Offer already sent or in progress for ${targetUserId}, skipping`);
            return;
          }
        }
        
        const peerConnection = createPeerConnection(targetUserId);

        // Add local stream tracks
        if (localStream && localStream.getTracks().length > 0) {
          localStream.getTracks().forEach((track) => {
            // Check if track is not already added
            const existingSender = peerConnection.getSenders().find(
              sender => sender.track && sender.track.id === track.id
            );
            if (!existingSender) {
              peerConnection.addTrack(track, localStream);
              console.log(`[useWebRTC] Added ${track.kind} track to peer connection for ${targetUserId}`);
            }
          });
        } else {
          console.warn(`[useWebRTC] No local stream or tracks available when sending offer to ${targetUserId}`);
        }

        // Create offer
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);

        // Send offer
        emit(SOCKET_EVENTS.OFFER, {
          roomId,
          targetUserId,
          offer,
        });
      } catch (error) {
        console.error('Error sending offer:', error);
      }
    },
    [localStream, createPeerConnection, emit, roomId, peers]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      Object.values(peers).forEach((peer) => peer.close());
      if (localStream) {
        localStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [peers, localStream]);

  return {
    localStream,
    peers,
    sendOffer,
    addPeer,
    removePeer,
  };
};

export default useWebRTC;

