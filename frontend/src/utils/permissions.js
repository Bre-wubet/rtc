/**
 * Permissions Helper
 * Request and check media permissions
 */

/**
 * Request microphone permission
 */
export const requestMicrophonePermission = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    return true;
  } catch (error) {
    console.error('Microphone permission denied:', error);
    return false;
  }
};

/**
 * Request camera permission
 */
export const requestCameraPermission = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    stream.getTracks().forEach((track) => track.stop());
    return true;
  } catch (error) {
    console.error('Camera permission denied:', error);
    return false;
  }
};

/**
 * Check if microphone permission is granted
 */
export const checkMicrophonePermission = async () => {
  try {
    const status = await navigator.permissions.query({ name: 'microphone' });
    return status.state === 'granted';
  } catch (error) {
    // Fallback for browsers that don't support permissions API
    return true;
  }
};

/**
 * Check if camera permission is granted
 */
export const checkCameraPermission = async () => {
  try {
    const status = await navigator.permissions.query({ name: 'camera' });
    return status.state === 'granted';
  } catch (error) {
    // Fallback for browsers that don't support permissions API
    return true;
  }
};

export default {
  requestMicrophonePermission,
  requestCameraPermission,
  checkMicrophonePermission,
  checkCameraPermission,
};

