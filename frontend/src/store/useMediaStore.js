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
      
      // Setup device change listener
      navigator.mediaDevices.addEventListener('devicechange', get().loadAvailableDevices);
      
      return {
        audioInputs,
        audioOutputs,
        videoInputs,
      };
    } catch (error) {
      console.error('Error loading media devices:', error);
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
       * Reset media state
       */
      reset: () => {
        set({
          audioOn: true,
          videoOn: true,
          microphoneMuted: false,
          cameraOff: false,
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

