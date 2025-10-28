/**
 * Connection Quality Indicator Component
 * Displays the current WebRTC connection quality and reconnection status with details
 */
import { useState } from 'react';

const ConnectionQualityIndicator = ({ quality, isReconnecting, stats }) => {
  const [showDetails, setShowDetails] = useState(false);

  // If reconnecting, show reconnecting status
  if (isReconnecting) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 bg-yellow-50 border border-yellow-200 rounded-lg" title="Reconnecting...">
        <div className="animate-spin">
          <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </div>
        <span className="text-sm text-yellow-700 font-medium">Reconnecting...</span>
      </div>
    );
  }

  // Define quality indicators based on quality value
  let qualityIndicator;
  let qualityText;
  let qualityColor;

  switch (quality) {
    case 'excellent':
      qualityIndicator = (
        <div className="flex space-x-0.5">
          <div className="w-1.5 h-4 bg-green-500 rounded-sm"></div>
          <div className="w-1.5 h-4 bg-green-500 rounded-sm"></div>
          <div className="w-1.5 h-4 bg-green-500 rounded-sm"></div>
          <div className="w-1.5 h-4 bg-green-500 rounded-sm"></div>
        </div>
      );
      qualityText = 'Excellent';
      qualityColor = 'text-green-500';
      break;
    case 'good':
      qualityIndicator = (
        <div className="flex space-x-0.5">
          <div className="w-1.5 h-4 bg-green-500 rounded-sm"></div>
          <div className="w-1.5 h-4 bg-green-500 rounded-sm"></div>
          <div className="w-1.5 h-4 bg-green-500 rounded-sm"></div>
          <div className="w-1.5 h-4 bg-gray-400 rounded-sm"></div>
        </div>
      );
      qualityText = 'Good';
      qualityColor = 'text-green-500';
      break;
    case 'fair':
      qualityIndicator = (
        <div className="flex space-x-0.5">
          <div className="w-1.5 h-4 bg-yellow-500 rounded-sm"></div>
          <div className="w-1.5 h-4 bg-yellow-500 rounded-sm"></div>
          <div className="w-1.5 h-4 bg-gray-400 rounded-sm"></div>
          <div className="w-1.5 h-4 bg-gray-400 rounded-sm"></div>
        </div>
      );
      qualityText = 'Fair';
      qualityColor = 'text-yellow-500';
      break;
    case 'poor':
      qualityIndicator = (
        <div className="flex space-x-0.5">
          <div className="w-1.5 h-4 bg-red-500 rounded-sm"></div>
          <div className="w-1.5 h-4 bg-gray-400 rounded-sm"></div>
          <div className="w-1.5 h-4 bg-gray-400 rounded-sm"></div>
          <div className="w-1.5 h-4 bg-gray-400 rounded-sm"></div>
        </div>
      );
      qualityText = 'Poor';
      qualityColor = 'text-red-500';
      break;
    default:
      qualityIndicator = (
        <div className="flex space-x-0.5">
          <div className="w-1.5 h-4 bg-gray-400 rounded-sm"></div>
          <div className="w-1.5 h-4 bg-gray-400 rounded-sm"></div>
          <div className="w-1.5 h-4 bg-gray-400 rounded-sm"></div>
          <div className="w-1.5 h-4 bg-gray-400 rounded-sm"></div>
        </div>
      );
      qualityText = 'Unknown';
      qualityColor = 'text-gray-400';
  }

  return (
    <div className="relative">
      <button
        onClick={() => setShowDetails(!showDetails)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors"
        title={`Connection quality: ${qualityText}${stats ? ' (click for details)' : ''}`}
      >
        {qualityIndicator}
        <span className={`text-sm font-medium ${qualityColor}`}>{qualityText}</span>
      </button>

      {/* Details Popup */}
      {showDetails && stats && (
        <div className="absolute top-full right-0 mt-2 w-64 bg-white border rounded-lg shadow-lg p-4 z-10">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-semibold text-gray-900">Connection Stats</h4>
            <button
              onClick={() => setShowDetails(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          </div>
          
          <div className="space-y-2 text-sm">
            {stats.packetsLost !== undefined && stats.packetsReceived !== undefined && (
              <div className="flex justify-between">
                <span className="text-gray-600">Packet Loss:</span>
                <span className="font-medium">
                  {((stats.packetsLost / (stats.packetsLost + stats.packetsReceived)) * 100).toFixed(2)}%
                </span>
              </div>
            )}
            
            {stats.jitter !== undefined && (
              <div className="flex justify-between">
                <span className="text-gray-600">Jitter:</span>
                <span className="font-medium">{(stats.jitter * 1000).toFixed(1)} ms</span>
              </div>
            )}
            
            {stats.packetsReceived !== undefined && (
              <div className="flex justify-between">
                <span className="text-gray-600">Packets Received:</span>
                <span className="font-medium">{stats.packetsReceived.toLocaleString()}</span>
              </div>
            )}
            
            {stats.packetsLost !== undefined && (
              <div className="flex justify-between">
                <span className="text-gray-600">Packets Lost:</span>
                <span className="font-medium text-red-600">{stats.packetsLost.toLocaleString()}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ConnectionQualityIndicator;