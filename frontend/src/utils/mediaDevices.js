/**
 * Media Devices Helper
 * List and manage microphone, camera, and speaker devices
 */

/**
 * Get all media input devices
 */
export const getMediaDevices = async () => {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return {
      audioInputs: devices.filter((d) => d.kind === 'audioinput'),
      audioOutputs: devices.filter((d) => d.kind === 'audiooutput'),
      videoInputs: devices.filter((d) => d.kind === 'videoinput'),
    };
  } catch (error) {
    console.error('Error getting media devices:', error);
    return {
      audioInputs: [],
      audioOutputs: [],
      videoInputs: [],
    };
  }
};

/**
 * Get default media devices
 */
export const getDefaultMediaDevices = async () => {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const audioInput = devices.find(
      (d) => d.kind === 'audioinput' && d.deviceId === 'default'
    );
    const videoInput = devices.find(
      (d) => d.kind === 'videoinput' && d.deviceId === 'default'
    );

    return {
      audioInput: audioInput?.deviceId || null,
      videoInput: videoInput?.deviceId || null,
    };
  } catch (error) {
    console.error('Error getting default media devices:', error);
    return {
      audioInput: null,
      videoInput: null,
    };
  }
};

/**
 * Request microphone with specific device
 */
export const getMicrophoneStream = async (deviceId = null) => {
  try {
    const constraints = {
      audio: deviceId ? { deviceId: { exact: deviceId } } : true,
    };
    return await navigator.mediaDevices.getUserMedia(constraints);
  } catch (error) {
    console.error('Error getting microphone stream:', error);
    throw error;
  }
};

/**
 * Request camera with specific device
 */
export const getCameraStream = async (deviceId = null) => {
  try {
    const constraints = {
      video: deviceId ? { deviceId: { exact: deviceId } } : true,
    };
    return await navigator.mediaDevices.getUserMedia(constraints);
  } catch (error) {
    console.error('Error getting camera stream:', error);
    throw error;
  }
};

/**
 * Request both audio and video with specific devices
 */
export const getMediaStream = async (audioDeviceId = null, videoDeviceId = null) => {
  try {
    const constraints = {
      audio: audioDeviceId ? { deviceId: { exact: audioDeviceId } } : true,
      video: videoDeviceId ? { deviceId: { exact: videoDeviceId } } : true,
    };
    return await navigator.mediaDevices.getUserMedia(constraints);
  } catch (error) {
    console.error('Error getting media stream:', error);
    throw error;
  }
};

/**
 * Set output device (speaker)
 */
export const setOutputDevice = async (deviceId, audioElement) => {
  try {
    if (audioElement.setSinkId) {
      await audioElement.setSinkId(deviceId);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error setting output device:', error);
    return false;
  }
};

export default {
  getMediaDevices,
  getDefaultMediaDevices,
  getMicrophoneStream,
  getCameraStream,
  getMediaStream,
  setOutputDevice,
};

