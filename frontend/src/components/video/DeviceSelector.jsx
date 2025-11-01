/**
 * DeviceSelector Component
 * Select microphone and camera devices
 */
import { useEffect, useState } from 'react';
import { getMediaDevices } from '../../utils/mediaDevices.js';

const DeviceSelector = ({ onDeviceChange }) => {
  const [devices, setDevices] = useState({
    audioInputs: [],
    audioOutputs: [],
    videoInputs: [],
  });

  const [selectedDevices, setSelectedDevices] = useState({
    audioInput: 'default',
    audioOutput: 'default',
    videoInput: 'default',
  });

  useEffect(() => {
    const loadDevices = async () => {
      const availableDevices = await getMediaDevices();
      setDevices(availableDevices);
    };

    loadDevices();

    // Reload on device change
    navigator.mediaDevices.addEventListener('devicechange', loadDevices);
    return () => {
      navigator.mediaDevices.removeEventListener('devicechange', loadDevices);
    };
  }, []);

  const handleDeviceChange = (type, deviceId) => {
    const newSelection = {
      ...selectedDevices,
      [type]: deviceId,
    };
    setSelectedDevices(newSelection);
    onDeviceChange?.(newSelection);
  };

  return (
    <div className="space-y-4">
      {/* Microphone */}
      <div>
        <label htmlFor="device-audio-input" className="block text-sm font-medium text-gray-700 mb-2">
          Microphone
        </label>
        <select
          id="device-audio-input"
          name="audioInput"
          value={selectedDevices.audioInput}
          onChange={(e) => handleDeviceChange('audioInput', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {devices.audioInputs.map((device) => (
            <option key={device.deviceId} value={device.deviceId}>
              {device.label || `Microphone ${device.deviceId.slice(0, 8)}`}
            </option>
          ))}
        </select>
      </div>

      {/* Camera */}
      <div>
        <label htmlFor="device-video-input" className="block text-sm font-medium text-gray-700 mb-2">
          Camera
        </label>
        <select
          id="device-video-input"
          name="videoInput"
          value={selectedDevices.videoInput}
          onChange={(e) => handleDeviceChange('videoInput', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {devices.videoInputs.map((device) => (
            <option key={device.deviceId} value={device.deviceId}>
              {device.label || `Camera ${device.deviceId.slice(0, 8)}`}
            </option>
          ))}
        </select>
      </div>

      {/* Speaker */}
      <div>
        <label htmlFor="device-audio-output" className="block text-sm font-medium text-gray-700 mb-2">
          Speaker
        </label>
        <select
          id="device-audio-output"
          name="audioOutput"
          value={selectedDevices.audioOutput}
          onChange={(e) => handleDeviceChange('audioOutput', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {devices.audioOutputs.map((device) => (
            <option key={device.deviceId} value={device.deviceId}>
              {device.label || `Speaker ${device.deviceId.slice(0, 8)}`}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default DeviceSelector;

