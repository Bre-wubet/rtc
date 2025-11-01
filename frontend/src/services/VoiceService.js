/**
 * Voice Service
 * Handles audio/voice-specific operations and utilities
 */
import usePeerStore from '../store/usePeerStore.js';
import useMediaStore from '../store/useMediaStore.js';

class VoiceService {
  /**
   * Start audio/microphone stream
   * @returns {Promise<MediaStream>} Audio stream
   */
  async startAudio() {
    try {
      const { setAudio } = useMediaStore.getState();
      setAudio(true);
      // The actual stream will be managed by useMediaStream hook
      return null;
    } catch (error) {
      console.error('Error starting audio:', error);
      throw error;
    }
  }

  /**
   * Stop audio/microphone stream
   */
  stopAudio() {
    try {
      const { setAudio } = useMediaStore.getState();
      setAudio(false);
    } catch (error) {
      console.error('Error stopping audio:', error);
      throw error;
    }
  }

  /**
   * Toggle audio/microphone on/off
   */
  toggleAudio() {
    try {
      const { toggleAudio } = useMediaStore.getState();
      toggleAudio();
    } catch (error) {
      console.error('Error toggling audio:', error);
      throw error;
    }
  }

  /**
   * Switch microphone device
   * @param {string} deviceId - Microphone device ID
   */
  async switchMicrophone(deviceId) {
    try {
      const { setSelectedDevice } = useMediaStore.getState();
      setSelectedDevice('audioInput', deviceId);
      // Trigger stream reinitialization
      const { initializeStream } = useMediaStore.getState();
      if (initializeStream) {
        await initializeStream();
      }
    } catch (error) {
      console.error('Error switching microphone:', error);
      throw error;
    }
  }

  /**
   * Switch speaker/audio output device
   * @param {string} deviceId - Audio output device ID
   */
  async switchSpeaker(deviceId) {
    try {
      const { setSelectedDevice } = useMediaStore.getState();
      setSelectedDevice('audioOutput', deviceId);
      // Note: Browser limitations may prevent programmatic speaker switching
      // This sets the preference, but user may need to change it in system settings
    } catch (error) {
      console.error('Error switching speaker:', error);
      throw error;
    }
  }

  /**
   * Get audio quality stats for a peer
   * @param {string} userId - User ID
   * @returns {Object} Audio stats
   */
  getAudioStats(userId) {
    try {
      const { peerConnectionStats } = usePeerStore.getState();
      const stats = peerConnectionStats[userId];
      if (stats && stats.audio) {
        return stats.audio;
      }
      return null;
    } catch (error) {
      console.error('Error getting audio stats:', error);
      return null;
    }
  }

  /**
   * Check if audio is enabled
   * @returns {boolean}
   */
  isAudioEnabled() {
    const { audioOn } = useMediaStore.getState();
    return audioOn;
  }

  /**
   * Check if user is muted
   * @returns {boolean}
   */
  isMuted() {
    return !this.isAudioEnabled();
  }

  /**
   * Get available audio input devices
   * @returns {Promise<Array>} List of audio input devices
   */
  async getAudioInputDevices() {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices.filter(device => device.kind === 'audioinput');
    } catch (error) {
      console.error('Error getting audio input devices:', error);
      return [];
    }
  }

  /**
   * Get available audio output devices
   * @returns {Promise<Array>} List of audio output devices
   */
  async getAudioOutputDevices() {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices.filter(device => device.kind === 'audiooutput');
    } catch (error) {
      console.error('Error getting audio output devices:', error);
      return [];
    }
  }
}

export default new VoiceService();

