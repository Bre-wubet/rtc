/**
 * Video Service
 * Handles video-specific operations and utilities
 */
import usePeerStore from '../store/usePeerStore.js';
import useMediaStore from '../store/useMediaStore.js';

class VideoService {
  /**
   * Start video stream
   * @returns {Promise<MediaStream>} Video stream
   */
  async startVideo() {
    try {
      const { setVideo } = useMediaStore.getState();
      setVideo(true);
      // The actual stream will be managed by useMediaStream hook
      return null;
    } catch (error) {
      console.error('Error starting video:', error);
      throw error;
    }
  }

  /**
   * Stop video stream
   */
  stopVideo() {
    try {
      const { setVideo } = useMediaStore.getState();
      setVideo(false);
    } catch (error) {
      console.error('Error stopping video:', error);
      throw error;
    }
  }

  /**
   * Toggle video on/off
   */
  toggleVideo() {
    try {
      const { toggleVideo } = useMediaStore.getState();
      toggleVideo();
    } catch (error) {
      console.error('Error toggling video:', error);
      throw error;
    }
  }

  /**
   * Switch camera device
   * @param {string} deviceId - Camera device ID
   */
  async switchCamera(deviceId) {
    try {
      const { setSelectedDevice } = useMediaStore.getState();
      setSelectedDevice('videoInput', deviceId);
      // Trigger stream reinitialization
      const { initializeStream } = useMediaStore.getState();
      if (initializeStream) {
        await initializeStream();
      }
    } catch (error) {
      console.error('Error switching camera:', error);
      throw error;
    }
  }

  /**
   * Get video quality stats for a peer
   * @param {string} userId - User ID
   * @returns {Object} Video stats
   */
  getVideoStats(userId) {
    try {
      const { peerConnectionStats } = usePeerStore.getState();
      return peerConnectionStats[userId] || null;
    } catch (error) {
      console.error('Error getting video stats:', error);
      return null;
    }
  }

  /**
   * Check if video is enabled
   * @returns {boolean}
   */
  isVideoEnabled() {
    const { videoOn } = useMediaStore.getState();
    return videoOn;
  }

  /**
   * Get available video devices
   * @returns {Promise<Array>} List of video devices
   */
  async getVideoDevices() {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices.filter(device => device.kind === 'videoinput');
    } catch (error) {
      console.error('Error getting video devices:', error);
      return [];
    }
  }
}

export default new VideoService();

