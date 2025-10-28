/**
 * Media Store (Zustand)
 * Manages microphone, camera, and device settings
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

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

