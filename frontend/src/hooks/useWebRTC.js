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
          const currentState = existingPeer.signalingState;
          
          // If connection is closed, clean it up and create new one
          if (currentState === 'closed' || existingPeer.connectionState === 'closed') {
            console.log(`[useWebRTC] Existing connection is closed for ${peerUserId}, cleaning up and creating new one`);
            existingPeer.close();
            removePeer(peerUserId);
          } else if (currentState === 'have-remote-offer' || currentState === 'stable') {
            // Already handling this offer or connection is stable - ignore duplicate
            console.log(`[useWebRTC] Already handling offer for ${peerUserId} (state: ${currentState}), ignoring duplicate`);
            return;
          } else if (currentState === 'have-local-offer') {
            // We already sent an offer and are waiting for answer - this is a race condition
            // Close the existing connection and handle this offer instead (to avoid conflicts)
            console.warn(`[useWebRTC] Race condition: received offer from ${peerUserId} while we have pending offer (state: ${currentState}). Closing our connection and handling incoming offer.`);
            try {
              existingPeer.close();
              removePeer(peerUserId);
            } catch (closeError) {
              console.error(`[useWebRTC] Error closing connection during race condition:`, closeError);
            }
          }
        }
        
        const peerConnection = createPeerConnection(peerUserId);
        
        // CRITICAL: Add local stream tracks BEFORE setting remote description
        // This ensures our audio/video is included in the answer
        // IMPORTANT: Add tracks in consistent order (audio first, then video) to match SDP m-line order
        if (localStream && localStream.getTracks().length > 0) {
          // Sort tracks: audio first, then video (matching typical SDP order)
          const audioTracks = localStream.getAudioTracks();
          const videoTracks = localStream.getVideoTracks();
          const orderedTracks = [...audioTracks, ...videoTracks];
          
          orderedTracks.forEach((track) => {
            // Check if track is not already added
            const existingSender = peerConnection.getSenders().find(
              sender => sender.track && sender.track.id === track.id
            );
            if (!existingSender) {
              try {
                peerConnection.addTrack(track, localStream);
                console.log(`[useWebRTC] Added ${track.kind} track (${track.enabled ? 'enabled' : 'disabled'}) to peer connection for ${peerUserId}`);
              } catch (err) {
                console.error(`[useWebRTC] Error adding ${track.kind} track:`, err);
              }
            } else {
              // Update existing track if needed
              if (existingSender.track?.id !== track.id) {
                existingSender.replaceTrack(track).catch(err => {
                  console.error(`[useWebRTC] Error replacing ${track.kind} track:`, err);
                });
              }
            }
          });
        } else {
          console.warn(`[useWebRTC] No local stream available when answering offer from ${peerUserId}, will answer anyway`);
        }
        
        // Set remote description
        await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
        console.log(`[useWebRTC] Remote description set for ${peerUserId}, signalingState: ${peerConnection.signalingState}`);

        // Create answer
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);
        console.log(`[useWebRTC] Answer created and local description set for ${peerUserId}`);

        // Send answer
        emit(SOCKET_EVENTS.ANSWER, {
          roomId,
          targetUserId: peerUserId,
          answer,
        });
        console.log(`[useWebRTC] Answer sent to ${peerUserId}`);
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

      if (!peerConnection) {
        console.warn(`[useWebRTC] No peer connection found for ${peerUserId} when receiving answer`);
        return;
      }

      // Check if connection is in a valid state
      if (
        peerConnection.signalingState === 'closed' ||
        peerConnection.connectionState === 'closed'
      ) {
        console.warn(`[useWebRTC] Cannot set remote description: connection is closed for ${peerUserId}`);
        return;
      }

      // CRITICAL: Check if we're in the correct state to receive an answer
      // We should be in "have-local-offer" state (we sent an offer, waiting for answer)
      // If we're in "have-remote-offer", it means we received an offer instead
      if (peerConnection.signalingState === 'have-remote-offer') {
        console.warn(`[useWebRTC] Received answer for ${peerUserId} but connection is in "have-remote-offer" state. This means we received an offer instead of sending one. Ignoring answer or connection needs to be reset.`);
        
        // This is a race condition - both peers sent offers
        // The connection is set up for receiving an offer, not sending one
        // We should close this connection and let the offer handler create a new one
        try {
          peerConnection.close();
          removePeer(peerUserId);
          console.log(`[useWebRTC] Closed mismatched connection for ${peerUserId} due to signaling state conflict`);
        } catch (closeError) {
          console.error(`[useWebRTC] Error closing mismatched connection:`, closeError);
        }
        return;
      }

      // Check if answer was already processed
      if (peerConnection.signalingState === 'have-remote-answer' || peerConnection.signalingState === 'stable') {
        console.debug(`[useWebRTC] Answer already processed for ${peerUserId} (state: ${peerConnection.signalingState}), ignoring duplicate`);
        return;
      }

      // Ensure we're in the correct state to receive an answer
      if (peerConnection.signalingState !== 'have-local-offer') {
        console.warn(`[useWebRTC] Cannot set remote description from answer: connection is in wrong state "${peerConnection.signalingState}" for ${peerUserId}. Expected "have-local-offer"`);
        return;
      }

      try {
        await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
        console.log(`[useWebRTC] Remote description set from answer for ${peerUserId}, signalingState: ${peerConnection.signalingState}`);
      } catch (error) {
        console.error(`[useWebRTC] Error handling answer for ${peerUserId}:`, error);
        
        // Handle different error types
        if (error.name === 'InvalidStateError') {
          // Check current state
          const currentState = peerConnection.signalingState;
          
          if (currentState === 'have-remote-answer' || currentState === 'stable') {
            console.debug(`[useWebRTC] Remote description already set for ${peerUserId} (state: ${currentState}), ignoring duplicate answer`);
          } else if (currentState === 'have-remote-offer') {
            // We're in wrong state - this shouldn't happen after our check above, but handle it anyway
            console.warn(`[useWebRTC] Connection in wrong state "${currentState}" for answer from ${peerUserId}, closing connection`);
            try {
              peerConnection.close();
              removePeer(peerUserId);
            } catch (closeError) {
              console.error(`[useWebRTC] Error closing connection:`, closeError);
            }
          } else {
            console.error(`[useWebRTC] InvalidStateError with unexpected state "${currentState}" for ${peerUserId}:`, error.message);
          }
        } else if (error.name === 'InvalidAccessError' || error.name === 'OperationError') {
          // SDP mismatch - the answer's m-line order doesn't match our offer
          console.error(`[useWebRTC] SDP mismatch for ${peerUserId}: ${error.message}`);
          
          // This usually means the other peer added tracks in a different order
          // Try to recover by closing and recreating the connection
          console.log(`[useWebRTC] Attempting to recover from SDP mismatch for ${peerUserId}`);
          
          try {
            // Close the problematic connection
            peerConnection.close();
            removePeer(peerUserId);
            
            // If we have the local stream and roomId, try to resend the offer
            // (This will be handled by the reconnection logic or calling code)
            console.log(`[useWebRTC] Closed connection for ${peerUserId}, will need to renegotiate`);
          } catch (recoveryError) {
            console.error(`[useWebRTC] Error during SDP mismatch recovery:`, recoveryError);
          }
        } else {
          // Other errors - log for debugging
          console.error(`[useWebRTC] Unexpected error setting remote description for ${peerUserId}:`, {
            name: error.name,
            message: error.message,
            signalingState: peerConnection.signalingState,
            connectionState: peerConnection.connectionState,
          });
        }
      }
    },
    [peers, removePeer]
  );

  // Handle ICE candidates
  const handleIceCandidate = useCallback(
    async (data) => {
      const peerUserId = data?.userId || data?.from || data?.senderId;
      const { candidate } = data;
      
      if (!peerUserId) {
        console.warn('[useWebRTC] Missing peer user ID in ICE candidate');
        return;
      }

      const peerConnection = peers[peerUserId];

      if (!peerConnection) {
        console.warn(`[useWebRTC] No peer connection found for ${peerUserId} when receiving ICE candidate`);
        return;
      }

      // Check if connection is in a valid state
      if (
        peerConnection.signalingState === 'closed' ||
        peerConnection.iceConnectionState === 'closed' ||
        peerConnection.connectionState === 'closed'
      ) {
        console.warn(`[useWebRTC] Cannot add ICE candidate: connection is closed for ${peerUserId}`);
        return;
      }

      try {
        // Handle null candidate (indicates end of ICE gathering)
        if (!candidate || candidate === null) {
          console.log(`[useWebRTC] Received null ICE candidate (end of gathering) for ${peerUserId}`);
          // Try to add null candidate - this is valid and indicates end of ICE gathering
          try {
            await peerConnection.addIceCandidate(null);
          } catch (nullCandidateError) {
            // Null candidate errors are often harmless - connection may already be established
            if (peerConnection.iceConnectionState !== 'connected' && 
                peerConnection.iceConnectionState !== 'completed') {
              console.debug(`[useWebRTC] Could not add null ICE candidate for ${peerUserId}:`, nullCandidateError.message);
            }
          }
          return;
        }

        // Validate candidate object
        if (typeof candidate !== 'object' || !candidate.candidate) {
          console.warn(`[useWebRTC] Invalid ICE candidate format for ${peerUserId}:`, candidate);
          return;
        }

        // Check if remote description is set - if not, queue the candidate
        if (peerConnection.remoteDescription === null) {
          console.log(`[useWebRTC] Remote description not set yet for ${peerUserId}, queueing ICE candidate`);
          // Queue candidate in peer store
          const { queueIceCandidate } = usePeerStore.getState();
          queueIceCandidate(peerUserId, candidate);
          
          // Also try adding after a short delay as fallback
          setTimeout(async () => {
            if (peerConnection.remoteDescription !== null && 
                peerConnection.signalingState !== 'closed') {
              try {
                await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
                console.debug(`[useWebRTC] Added queued ICE candidate for ${peerUserId}`);
              } catch (err) {
                // If still fails, it might be a duplicate or invalid candidate - ignore
                if (err.name !== 'OperationError' && err.name !== 'InvalidStateError') {
                  console.debug(`[useWebRTC] Could not add queued ICE candidate for ${peerUserId}:`, err.message);
                }
              }
            }
          }, 500);
          return;
        }

        // Add ICE candidate
        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
        console.debug(`[useWebRTC] Successfully added ICE candidate for ${peerUserId}`);
      } catch (error) {
        // Ignore certain errors that are common and harmless
        if (error.name === 'OperationError') {
          // Often means candidate was already added or is a duplicate
          console.debug(`[useWebRTC] ICE candidate operation error for ${peerUserId} (likely duplicate or invalid):`, error.message);
        } else if (error.name === 'InvalidStateError') {
          // Connection state changed - this is acceptable
          console.debug(`[useWebRTC] Cannot add ICE candidate for ${peerUserId}: connection state changed`);
        } else if (error.name === 'TypeError' && error.message.includes('candidate')) {
          // Invalid candidate format
          console.warn(`[useWebRTC] Invalid ICE candidate format for ${peerUserId}:`, error.message);
        } else {
          // Log other errors
          console.error(`[useWebRTC] Error adding ICE candidate for ${peerUserId}:`, error.name, error.message);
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
        if (!targetUserId) {
          console.warn('[useWebRTC] Cannot send offer: targetUserId is missing');
          return;
        }

        // Check if peer connection already exists
        if (peers[targetUserId]) {
          const existingPeer = peers[targetUserId];
          const currentState = existingPeer.signalingState;
          
          // If connection is closed or failed, clean it up
          if (existingPeer.signalingState === 'closed' || 
              existingPeer.connectionState === 'closed' ||
              existingPeer.iceConnectionState === 'closed' ||
              existingPeer.iceConnectionState === 'failed') {
            console.log(`[useWebRTC] Cleaning up failed/closed connection for ${targetUserId}`);
            existingPeer.close();
            removePeer(targetUserId);
          } else if (currentState === 'have-local-offer') {
            // We already sent an offer and are waiting for answer
            console.log(`[useWebRTC] Already sent offer to ${targetUserId} (state: ${currentState}), skipping duplicate offer`);
            return;
          } else if (currentState === 'have-remote-offer') {
            // They sent us an offer - we shouldn't send one back, wait for them to finish
            console.log(`[useWebRTC] Peer ${targetUserId} already sent us an offer (state: ${currentState}), skipping our offer`);
            return;
          } else if (currentState === 'stable' && 
                     (existingPeer.iceConnectionState === 'connected' || 
                      existingPeer.iceConnectionState === 'completed')) {
            // Connection is already established
            console.log(`[useWebRTC] Connection already established with ${targetUserId}, skipping offer`);
            return;
          }
        }
        
        const peerConnection = createPeerConnection(targetUserId);

        // Ensure local stream is ready
        const streamToUse = localStream;
        if (!streamToUse || streamToUse.getTracks().length === 0) {
          console.warn(`[useWebRTC] No local stream available when sending offer to ${targetUserId}, will send offer anyway`);
        } else {
          // Add local stream tracks in consistent order (audio first, then video)
          // This ensures SDP m-lines are in a predictable order
          const audioTracks = streamToUse.getAudioTracks();
          const videoTracks = streamToUse.getVideoTracks();
          const orderedTracks = [...audioTracks, ...videoTracks];
          
          orderedTracks.forEach((track) => {
            // Check if track is not already added
            const existingSender = peerConnection.getSenders().find(
              sender => sender.track && sender.track.id === track.id
            );
            if (!existingSender) {
              try {
                peerConnection.addTrack(track, streamToUse);
                console.log(`[useWebRTC] Added ${track.kind} track (${track.enabled ? 'enabled' : 'disabled'}) to peer connection for ${targetUserId}`);
              } catch (err) {
                console.error(`[useWebRTC] Error adding ${track.kind} track:`, err);
              }
            } else {
              // Update existing track if needed
              if (existingSender.track?.id !== track.id) {
                existingSender.replaceTrack(track).catch(err => {
                  console.error(`[useWebRTC] Error replacing ${track.kind} track:`, err);
                });
              }
            }
          });
        }

        // Create offer with proper configuration for one-to-one or many-to-many
        const offerOptions = {
          offerToReceiveAudio: true,
          offerToReceiveVideo: true,
        };

        const offer = await peerConnection.createOffer(offerOptions);
        await peerConnection.setLocalDescription(offer);

        // Send offer
        emit(SOCKET_EVENTS.OFFER, {
          roomId,
          targetUserId,
          offer,
        });

        console.log(`[useWebRTC] Offer sent to ${targetUserId} in room ${roomId}`);
      } catch (error) {
        console.error(`[useWebRTC] Error sending offer to ${targetUserId}:`, error);
      }
    },
    [localStream, createPeerConnection, emit, roomId, peers, removePeer]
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

