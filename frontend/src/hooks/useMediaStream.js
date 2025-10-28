/**
 * useMediaStream Hook
 * Manages user media streams (mic/camera)
 */
import { useEffect, useCallback, useState } from 'react';
import { useMediaStore } from '../store/useMediaStore.js';
import { usePeerStore } from '../store/usePeerStore.js';
import { getMediaDevices, getMediaStream } from '../utils/mediaDevices.js';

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

  // Get available devices on mount
  useEffect(() => {
    const loadDevices = async () => {
      try {
        const devices = await getMediaDevices();
        console.log('Available devices:', devices);
      } catch (error) {
        console.error('Error loading devices:', error);
      }
    };
    loadDevices();
  }, []);

  // Initialize media stream
  const initializeStream = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const audioDeviceId = selectedDevices.audioInput;
      const videoDeviceId = selectedDevices.videoInput;

      const stream = await getMediaStream(
        audioDeviceId,
        videoDeviceId
      );

      setLocalStream(stream);
      setError(null);
    } catch (error) {
      console.error('Error initializing media stream:', error);
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  }, [selectedDevices, setLocalStream]);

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
  const handleToggleVideo = useCallback(() => {
    if (localStream) {
      const videoTracks = localStream.getVideoTracks();
      videoTracks.forEach((track) => {
        track.enabled = !videoOn;
      });
    }
    toggleVideo();
  }, [localStream, videoOn, toggleVideo]);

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

