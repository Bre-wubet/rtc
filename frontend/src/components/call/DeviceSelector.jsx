/**
 * Device Selector Component
 * Allows users to select audio/video input and output devices
 */
import { useEffect } from 'react';
import useMediaStore from '../../store/useMediaStore.js';

const DeviceSelector = ({ onDeviceChange, onClose }) => {
  const { 
    availableDevices, 
    selectedDevices,
    loadAvailableDevices,
    isLoadingDevices,
    deviceError,
    clearDeviceError
  } = useMediaStore();

  // Load available devices on mount
  useEffect(() => {
    loadAvailableDevices();
    
    // Cleanup
    return () => {
      clearDeviceError();
    };
  }, []);

  const handleDeviceChange = (type, e) => {
    const deviceId = e.target.value;
    onDeviceChange(type, deviceId);
  };

  return (
    <div className="absolute bottom-20 right-0 bg-gray-800 p-4 rounded-lg shadow-lg w-80">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-medium text-white">Device Settings</h3>
        <button 
          onClick={onClose}
          className="text-gray-400 hover:text-white"
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </button>
      </div>

      {isLoadingDevices ? (
        <div className="text-center py-4">
          <p className="text-gray-300">Loading devices...</p>
        </div>
      ) : deviceError ? (
        <div className="text-center py-4">
          <p className="text-red-400">{deviceError}</p>
          <button 
            onClick={loadAvailableDevices}
            className="mt-2 px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Microphone selection */}
          <div>
            <label htmlFor="call-device-audio-input" className="block text-sm font-medium text-gray-300 mb-1">
              Microphone
            </label>
            <select
              id="call-device-audio-input"
              name="audioInput"
              value={selectedDevices.audioInput || ''}
              onChange={(e) => handleDeviceChange('audioInput', e)}
              className="w-full bg-gray-700 text-white rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select microphone</option>
              {availableDevices.audioInputs.map((device) => (
                <option key={device.deviceId} value={device.deviceId}>
                  {device.label || `Microphone ${device.deviceId.slice(0, 5)}...`}
                </option>
              ))}
            </select>
          </div>

          {/* Camera selection */}
          <div>
            <label htmlFor="call-device-video-input" className="block text-sm font-medium text-gray-300 mb-1">
              Camera
            </label>
            <select
              id="call-device-video-input"
              name="videoInput"
              value={selectedDevices.videoInput || ''}
              onChange={(e) => handleDeviceChange('videoInput', e)}
              className="w-full bg-gray-700 text-white rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select camera</option>
              {availableDevices.videoInputs.map((device) => (
                <option key={device.deviceId} value={device.deviceId}>
                  {device.label || `Camera ${device.deviceId.slice(0, 5)}...`}
                </option>
              ))}
            </select>
          </div>

          {/* Speaker selection */}
          <div>
            <label htmlFor="call-device-audio-output" className="block text-sm font-medium text-gray-300 mb-1">
              Speaker
            </label>
            <select
              id="call-device-audio-output"
              name="audioOutput"
              value={selectedDevices.audioOutput || ''}
              onChange={(e) => handleDeviceChange('audioOutput', e)}
              className="w-full bg-gray-700 text-white rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select speaker</option>
              {availableDevices.audioOutputs.map((device) => (
                <option key={device.deviceId} value={device.deviceId}>
                  {device.label || `Speaker ${device.deviceId.slice(0, 5)}...`}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </div>
  );
};

export default DeviceSelector;