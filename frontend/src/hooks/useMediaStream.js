/**
 * useMediaStream Hook
 * Manages user media streams (mic/camera)
 */
import { useEffect, useCallback, useRef, useState } from 'react';
import useMediaStore from '../store/useMediaStore.js';
import usePeerStore from '../store/usePeerStore.js';
import { getMediaDevices, getMicrophoneStream, getCameraStream } from '../utils/mediaDevices.js';
import { CALL_TYPE } from '../utils/constants.js';

// Import usePeerStore at module level for access in callbacks
const getPeerStore = () => usePeerStore.getState();

export const useMediaStream = () => {
  const {
    audioOn,
    videoOn,
    selectedDevices,
    setAudio,
    setVideo,
    toggleAudio,
    toggleVideo,
  } = useMediaStore();
  const { setLocalStream, localStream } = usePeerStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const isInitializingRef = useRef(false);

  // Note: Device loading is handled by useMediaStore.loadAvailableDevices
  // which has guards to prevent duplicate loads across all components
  // We don't need to load devices here since VideoCallRoom and other components
  // call loadAvailableDevices directly

  // Initialize media stream
  const initializeStream = useCallback(async () => {
    if (isInitializingRef.current) return; // prevent duplicate invokes in StrictMode/dev
    isInitializingRef.current = true;
    setIsLoading(true);
    setError(null);

    try {
      const audioDeviceId = selectedDevices.audioInput;
      const videoDeviceId = selectedDevices.videoInput;

      // Determine desired media based on current toggles
      const wantAudio = true; // always request audio for calls
      const wantVideo = videoOn === true; // request video only if enabled

      let audioStream = null;
      let videoStream = null;

      if (wantAudio) {
        try {
          audioStream = await getMicrophoneStream(audioDeviceId);
        } catch (e) {
          // If mic permission denied, surface error but continue to try video if requested
          console.warn('Microphone permission failed:', e);
        }
      }

      if (wantVideo) {
        try {
          videoStream = await getCameraStream(videoDeviceId);
        } catch (e) {
          // Fallback: if camera denied, continue with audio-only
          console.warn('Camera permission failed:', e);
        }
      }

      const tracks = [];
      if (audioStream) tracks.push(...audioStream.getAudioTracks());
      if (videoStream) tracks.push(...videoStream.getVideoTracks());

      if (tracks.length === 0) {
        // No permissions granted: set empty stream to keep UI stable and show actionable error
        setLocalStream(new MediaStream());
        setAudio(false);
        setVideo(false);
        setError('Microphone/Camera permission denied. Enable access and retry from browser address bar (lock icon).');
      } else {
        const combined = new MediaStream(tracks);
        setLocalStream(combined);
        setError(null);
      }
    } catch (error) {
      console.error('Error initializing media stream:', error);
      setError(error.message);
    } finally {
      setIsLoading(false);
      isInitializingRef.current = false;
    }
  }, [selectedDevices, videoOn, setLocalStream]);

  // Stop media stream
  const stopStream = useCallback(() => {
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
      setLocalStream(null);
    }
  }, [localStream, setLocalStream]);

  // Toggle audio
  const handleToggleAudio = useCallback(() => {
    if (localStream) {
      const audioTracks = localStream.getAudioTracks();
      audioTracks.forEach((track) => {
        track.enabled = !audioOn;
      });
    }
    toggleAudio();
  }, [localStream, audioOn, toggleAudio]);

  // Toggle video
  const handleToggleVideo = useCallback(async () => {
    const newVideoState = !videoOn;
    
    // Update store state first
    toggleVideo();
    
    // Get peer store to update all peer connections
    const { peers } = getPeerStore();
    
    if (localStream) {
      if (newVideoState) {
        // Video turned ON: add camera track
        try {
          const videoDeviceId = selectedDevices.videoInput;
          const videoStream = await getCameraStream(videoDeviceId);
          const videoTracks = videoStream.getVideoTracks();
          
          if (videoTracks.length > 0) {
            const videoTrack = videoTracks[0];
            // Add video track to existing stream
            localStream.addTrack(videoTrack);
            console.log('[useMediaStream] Video track added to local stream');
            
            // Update store with new stream (creates new reference to trigger updates)
            const newStream = new MediaStream(localStream.getTracks());
            setLocalStream(newStream);
            
            // Update all peer connections with new video track
            Object.entries(peers).forEach(([userId, peerConnection]) => {
              // Skip closed or invalid connections
              if (
                peerConnection.signalingState === 'closed' ||
                peerConnection.iceConnectionState === 'closed' ||
                peerConnection.connectionState === 'closed'
              ) {
                return;
              }

              try {
                const senders = peerConnection.getSenders();
                const videoSender = senders.find(
                  sender => sender.track && sender.track.kind === 'video'
                );
                
                if (videoSender) {
                  videoSender.replaceTrack(videoTrack).catch((err) => {
                    console.error(`[useMediaStream] Error replacing video track for ${userId}:`, err);
                  });
                } else {
                  // Only add track if connection is in a valid state
                  if (
                    peerConnection.signalingState !== 'closed' &&
                    peerConnection.iceConnectionState !== 'closed'
                  ) {
                    peerConnection.addTrack(videoTrack, newStream).catch((err) => {
                      console.error(`[useMediaStream] Error adding video track for ${userId}:`, err);
                    });
                  }
                }
              } catch (error) {
                console.error(`[useMediaStream] Error updating video track for ${userId}:`, error);
              }
            });
          }
        } catch (error) {
          console.error('[useMediaStream] Failed to enable camera:', error);
          // Revert video state if failed
          toggleVideo();
          setError('Failed to enable camera. Please check permissions.');
        }
      } else {
        // Video turned OFF: stop and remove video tracks
        const videoTracks = localStream.getVideoTracks();
        videoTracks.forEach((track) => {
          track.stop();
          localStream.removeTrack(track);
        });
        console.log('[useMediaStream] Video tracks removed from local stream');
        
        // Update store with new stream (creates new reference to trigger updates)
        const audioTracks = localStream.getAudioTracks();
        const newStream = new MediaStream(audioTracks);
        setLocalStream(newStream);
        
        // Update all peer connections - remove video track
        Object.entries(peers).forEach(([userId, peerConnection]) => {
          // Skip closed or invalid connections
          if (
            peerConnection.signalingState === 'closed' ||
            peerConnection.iceConnectionState === 'closed' ||
            peerConnection.connectionState === 'closed'
          ) {
            return;
          }

          try {
            const senders = peerConnection.getSenders();
            const videoSender = senders.find(
              sender => sender.track && sender.track.kind === 'video'
            );
            
            if (videoSender && videoSender.track) {
              videoSender.track.enabled = false;
              // Replace with null to effectively disable video
              videoSender.replaceTrack(null).catch((err) => {
                console.error(`[useMediaStream] Error disabling video track for ${userId}:`, err);
              });
            }
          } catch (error) {
            console.error(`[useMediaStream] Error updating video track for ${userId}:`, error);
          }
        });
      }
    } else if (newVideoState) {
      // No stream yet but video requested - initialize full stream
      await initializeStream();
    }
  }, [localStream, videoOn, toggleVideo, selectedDevices, setLocalStream, initializeStream]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (localStream) {
        localStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [localStream]);

  return {
    localStream,
    audioOn,
    videoOn,
    isLoading,
    error,
    initializeStream,
    stopStream,
    toggleAudio: handleToggleAudio,
    toggleVideo: handleToggleVideo,
    setAudio,
    setVideo,
  };
};

export default useMediaStream;

