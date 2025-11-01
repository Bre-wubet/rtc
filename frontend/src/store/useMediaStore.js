/**
 * Media Store (Zustand)
 * Manages microphone, camera, and device settings
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import usePeerStore from './usePeerStore.js';

const useMediaStore = create(
  persist(
    (set, get) => ({
      // State
  audioOn: true,
  videoOn: true,
  microphoneMuted: false,
  cameraOff: false,
  screenSharing: false,
  screenStream: null,
  availableDevices: {
    audioInputs: [],
    audioOutputs: [],
    videoInputs: [],
  },
  selectedDevices: {
    audioInput: null,
    audioOutput: null,
    videoInput: null,
  },
  isLoadingDevices: false,
  deviceError: null,

      // Actions
      /**
       * Toggle audio
       */
      toggleAudio: () => {
        set((state) => ({
          audioOn: !state.audioOn,
          microphoneMuted: !state.microphoneMuted,
        }));
      },

      /**
       * Toggle video
       */
      toggleVideo: () => {
        set((state) => ({
          videoOn: !state.videoOn,
          cameraOff: !state.cameraOff,
        }));
      },

      /**
       * Set audio state
       */
      setAudio: (audioOn) => {
        set({ audioOn, microphoneMuted: !audioOn });
      },

      /**
       * Set video state
       */
      setVideo: (videoOn) => {
        set({ videoOn, cameraOff: !videoOn });
      },

      /**
       * Set available devices
       */
      setAvailableDevices: (devices) => {
        set({ availableDevices: devices });
      },

      /**
   * Set selected devices
   */
  setSelectedDevices: (devices) => {
    set((state) => ({
      selectedDevices: { ...state.selectedDevices, ...devices },
    }));
  },
  
  /**
   * Load available media devices
   */
  loadAvailableDevices: async () => {
    const state = get();
    
    // If devices are already loaded and we have devices, don't reload
    if (!state.isLoadingDevices && 
        state.availableDevices.audioInputs.length > 0 && 
        state.availableDevices.videoInputs.length > 0) {
      console.debug('[useMediaStore] Devices already loaded, skipping reload');
      return {
        audioInputs: state.availableDevices.audioInputs,
        audioOutputs: state.availableDevices.audioOutputs,
        videoInputs: state.availableDevices.videoInputs,
      };
    }
    
    // If already loading, wait for it to complete
    if (state.isLoadingDevices) {
      console.debug('[useMediaStore] Devices already loading, waiting...');
      // Wait up to 5 seconds for loading to complete
      let waited = 0;
      while (get().isLoadingDevices && waited < 5000) {
        await new Promise(resolve => setTimeout(resolve, 100));
        waited += 100;
      }
      
      const finalState = get();
      if (!finalState.isLoadingDevices && finalState.availableDevices.audioInputs.length > 0) {
        return {
          audioInputs: finalState.availableDevices.audioInputs,
          audioOutputs: finalState.availableDevices.audioOutputs,
          videoInputs: finalState.availableDevices.videoInputs,
        };
      }
    }
    
    set({ isLoadingDevices: true, deviceError: null });
    
    try {
      // Request permission to access devices
      await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      
      // Get all devices
      const devices = await navigator.mediaDevices.enumerateDevices();
      
      // Filter and categorize devices
      const audioInputs = devices.filter(device => device.kind === 'audioinput');
      const audioOutputs = devices.filter(device => device.kind === 'audiooutput');
      const videoInputs = devices.filter(device => device.kind === 'videoinput');
      
      set({
        availableDevices: {
          audioInputs,
          audioOutputs,
          videoInputs,
        },
        isLoadingDevices: false,
      });
      
      // Set default devices if not already set
      const { selectedDevices } = get();
      const newSelectedDevices = { ...selectedDevices };
      
      if (!selectedDevices.audioInput && audioInputs.length > 0) {
        newSelectedDevices.audioInput = audioInputs[0].deviceId;
      }
      
      if (!selectedDevices.audioOutput && audioOutputs.length > 0) {
        newSelectedDevices.audioOutput = audioOutputs[0].deviceId;
      }
      
      if (!selectedDevices.videoInput && videoInputs.length > 0) {
        newSelectedDevices.videoInput = videoInputs[0].deviceId;
      }
      
      set({ selectedDevices: newSelectedDevices });
      
      // Setup device change listener (only once)
      if (!state.availableDevices.audioInputs.length) {
        navigator.mediaDevices.addEventListener('devicechange', get().loadAvailableDevices);
      }
      
      console.log('[useMediaStore] Devices loaded successfully:', {
        audioInputs: audioInputs.length,
        audioOutputs: audioOutputs.length,
        videoInputs: videoInputs.length
      });
      
      return {
        audioInputs,
        audioOutputs,
        videoInputs,
      };
    } catch (error) {
      console.error('[useMediaStore] Error loading media devices:', error);
      set({ 
        deviceError: error.message || 'Failed to access media devices',
        isLoadingDevices: false 
      });
      return null;
    }
  },
  
  /**
   * Switch audio input device
   */
  switchAudioInput: async (deviceId) => {
    try {
      if (!deviceId) return;
      
      // Update selected device in media store
      set(state => ({
        selectedDevices: {
          ...state.selectedDevices,
          audioInput: deviceId
        }
      }));
      
      // Use peer store to handle the actual device switching
      const { switchAudioInput } = usePeerStore.getState();
      await switchAudioInput(deviceId);
      
      return true;
    } catch (error) {
      console.error('Error switching audio input:', error);
      set({ deviceError: error.message || 'Failed to switch audio device' });
      return false;
    }
  },
  
  /**
   * Switch video input device
   */
  switchVideoInput: async (deviceId) => {
    try {
      if (!deviceId) return;
      
      // Update selected device in media store
      set(state => ({
        selectedDevices: {
          ...state.selectedDevices,
          videoInput: deviceId
        }
      }));
      
      // Use peer store to handle the actual device switching
      const { switchVideoInput } = usePeerStore.getState();
      await switchVideoInput(deviceId);
      
      return true;
    } catch (error) {
      console.error('Error switching video input:', error);
      set({ deviceError: error.message || 'Failed to switch video device' });
      return false;
    }
  },
  
  /**
   * Switch audio output device
   */
  switchAudioOutput: async (deviceId) => {
    try {
      if (!deviceId) return;
      
      // Update selected device in media store
      set(state => ({
        selectedDevices: {
          ...state.selectedDevices,
          audioOutput: deviceId
        }
      }));
      
      // Apply to all audio elements with setSinkId
      const audioElements = document.querySelectorAll('audio');
      const promises = Array.from(audioElements).map(audio => {
        if (audio.setSinkId) {
          return audio.setSinkId(deviceId);
        }
        return Promise.resolve();
      });
      
      await Promise.all(promises);
      
      // Also update in peer store
      const { setAudioOutput } = usePeerStore.getState();
      setAudioOutput(deviceId);
      
      return true;
    } catch (error) {
      console.error('Error switching audio output:', error);
      set({ deviceError: error.message || 'Failed to switch speaker' });
      return false;
    }
  },

      /**
       * Get selected audio input device
       */
      getSelectedAudioInput: () => {
        return get().selectedDevices.audioInput;
      },

      /**
       * Get selected audio output device
       */
      getSelectedAudioOutput: () => {
        return get().selectedDevices.audioOutput;
      },

      /**
   * Get selected video input device
   */
  getSelectedVideoInput: () => {
    return get().selectedDevices.videoInput;
  },
  
  /**
   * Clear device error
   */
  clearDeviceError: () => set({ deviceError: null }),

  /**
   * Start screen sharing
   */
  startScreenShare: async () => {
    try {
      // Request screen sharing permission
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          cursor: 'always',
          displaySurface: 'monitor',
        },
        audio: false,
      });

      // Store the screen stream
      set({ screenStream, screenSharing: true });

      // Handle when user stops sharing via browser UI
      screenStream.getVideoTracks()[0].addEventListener('ended', () => {
        get().stopScreenShare();
      });

      // Update peer connections with screen share track
      const { peers } = usePeerStore.getState();
      Object.values(peers).forEach((peer) => {
        const videoSenders = peer.getSenders().filter((sender) => sender.track?.kind === 'video');
        
        if (videoSenders.length > 0) {
          // Replace camera with screen share
          videoSenders[0].replaceTrack(screenStream.getVideoTracks()[0]);
        } else {
          // Add screen share track
          peer.addTrack(screenStream.getVideoTracks()[0], screenStream);
        }
      });

      return true;
    } catch (error) {
      console.error('Error starting screen share:', error);
      set({ 
        deviceError: error.message || 'Failed to start screen sharing',
        screenSharing: false 
      });
      return false;
    }
  },

  /**
   * Stop screen sharing
   */
  stopScreenShare: async () => {
    const { screenStream } = get();
    
    if (screenStream) {
      // Stop all tracks
      screenStream.getTracks().forEach((track) => track.stop());
      
      // Restore camera if it was on before
      if (get().videoOn) {
        try {
          const videoConstraints = {
            video: {
              deviceId: get().selectedDevices.videoInput 
                ? { exact: get().selectedDevices.videoInput }
                : undefined,
            },
          };
          
          const cameraStream = await navigator.mediaDevices.getUserMedia(videoConstraints);
          const videoTrack = cameraStream.getVideoTracks()[0];
          
          // Update peer connections to use camera again
          const { peers } = usePeerStore.getState();
          Object.values(peers).forEach((peer) => {
            const videoSenders = peer.getSenders().filter((sender) => sender.track?.kind === 'video');
            
            if (videoSenders.length > 0) {
              videoSenders[0].replaceTrack(videoTrack);
            }
          });
          
          // Update local stream
          const { localStream, setLocalStream } = usePeerStore.getState();
          if (localStream) {
            const audioTracks = localStream.getAudioTracks();
            const newStream = new MediaStream([...audioTracks, videoTrack]);
            setLocalStream(newStream);
          }
        } catch (error) {
          console.error('Error restoring camera:', error);
        }
      }
    }
    
    set({ screenStream: null, screenSharing: false });
  },

  /**
   * Toggle screen sharing
   */
  toggleScreenShare: async () => {
    if (get().screenSharing) {
      await get().stopScreenShare();
      return false;
    } else {
      return await get().startScreenShare();
    }
  },

      /**
       * Reset media state
       */
      reset: () => {
        // Stop screen sharing if active
        if (get().screenSharing) {
          get().stopScreenShare();
        }
        
        set({
          audioOn: true,
          videoOn: true,
          microphoneMuted: false,
          cameraOff: false,
          screenSharing: false,
          screenStream: null,
        });
      },
    }),
    {
      name: 'media-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        selectedDevices: state.selectedDevices,
        audioOn: state.audioOn,
        videoOn: state.videoOn,
      }),
    }
  )
);

export default useMediaStore;

