/**
 * Call Controls Component
 * Provides UI controls for managing a WebRTC call
 */
import { useState } from 'react';
import useMediaStore from '../../store/useMediaStore.js';
import usePeerStore from '../../store/usePeerStore.js';
import { useMediaStream } from '../../hooks/useMediaStream.js';
import DeviceSelector from './DeviceSelector.jsx';
import ConnectionQualityIndicator from './ConnectionQualityIndicator.jsx';
import Button from '../shared/Button.jsx';

const CallControls = ({ onEndCall }) => {
  const [showDeviceSelector, setShowDeviceSelector] = useState(false);
  
  const { 
    audioOn, videoOn,
    screenSharing, toggleScreenShare,
    availableDevices, selectedDevices,
    switchAudioInput, switchVideoInput, switchAudioOutput
  } = useMediaStore();
  
  // Use proper toggle handlers from useMediaStream that update tracks
  const { toggleAudio: handleToggleAudio, toggleVideo: handleToggleVideo } = useMediaStream();
  
  const { connectionQuality, isReconnecting, endCall, peerConnectionStats } = usePeerStore();

  const handleEndCall = () => {
    endCall();
    onEndCall?.();
  };

  const handleDeviceChange = (type, deviceId) => {
    switch (type) {
      case 'audioInput':
        switchAudioInput(deviceId);
        break;
      case 'audioOutput':
        switchAudioOutput(deviceId);
        break;
      case 'videoInput':
        switchVideoInput(deviceId);
        break;
      default:
        console.warn('Unknown device type:', type);
    }
  };

  return (
    <div className="bg-gray-800 p-4 rounded-lg shadow-lg flex items-center justify-between">
      <div className="flex items-center space-x-2">
        {/* Connection status */}
        <ConnectionQualityIndicator 
          quality={connectionQuality} 
          isReconnecting={isReconnecting}
          stats={Object.values(peerConnectionStats)[0]}
        />
      </div>
      
      <div className="flex items-center space-x-4">
        {/* Mute/Unmute button */}
        <Button
          onClick={handleToggleAudio}
          variant={audioOn ? 'primary' : 'danger'}
          title={audioOn ? 'Mute microphone' : 'Unmute microphone'}
          className="rounded-full p-3"
        >
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
            {audioOn ? (
              <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" />
            ) : (
              <path fillRule="evenodd" d="M13.477 14.89A6 6 0 015.11 6.524l8.367 8.368zm1.414-1.414L6.524 5.11a6 6 0 018.367 8.367zM18 10a8 8 0 11-16 0 8 8 0 0116 0z" clipRule="evenodd" />
            )}
          </svg>
        </Button>

        {/* Camera toggle button */}
        <Button
          onClick={handleToggleVideo}
          variant={videoOn ? 'primary' : 'danger'}
          title={videoOn ? 'Turn off camera' : 'Turn on camera'}
          className="rounded-full p-3"
        >
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
            {videoOn ? (
              <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
            ) : (
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            )}
          </svg>
        </Button>

        {/* Screen Share button */}
        <Button
          onClick={toggleScreenShare}
          variant={screenSharing ? 'success' : 'secondary'}
          title={screenSharing ? 'Stop sharing screen' : 'Share screen'}
          className="rounded-full p-3"
        >
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
            {screenSharing ? (
              <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 011 1v8a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm2 1v6h10V5H5z" clipRule="evenodd" />
            ) : (
              <path d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            )}
          </svg>
        </Button>

        {/* Device settings button */}
        <Button
          onClick={() => setShowDeviceSelector(!showDeviceSelector)}
          variant="secondary"
          title="Device settings"
          className="rounded-full p-3"
        >
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
          </svg>
        </Button>

        {/* End call button */}
        <Button
          onClick={handleEndCall}
          variant="danger"
          title="End call"
          className="rounded-full p-3"
        >
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
            <path d="M2.93 17.07A10 10 0 1117.07 2.93 10 10 0 012.93 17.07zm1.41-1.41A8 8 0 1015.66 4.34 8 8 0 004.34 15.66zm9.9-8.49L11.41 10l2.83 2.83-1.41 1.41L10 11.41l-2.83 2.83-1.41-1.41L8.59 10 5.76 7.17l1.41-1.41L10 8.59l2.83-2.83 1.41 1.41z" />
          </svg>
        </Button>
      </div>

      {/* Device selector dropdown */}
      {showDeviceSelector && (
        <DeviceSelector
          availableDevices={availableDevices}
          selectedDevices={selectedDevices}
          onDeviceChange={handleDeviceChange}
          onClose={() => setShowDeviceSelector(false)}
        />
      )}
    </div>
  );
};

export default CallControls;