/**
 * Connection Quality Indicator Component
 * Displays the current WebRTC connection quality and reconnection status
 */
import React from 'react';

const ConnectionQualityIndicator = ({ quality, isReconnecting }) => {
  // If reconnecting, show reconnecting status
  if (isReconnecting) {
    return (
      <div className="flex items-center space-x-1" title="Reconnecting...">
        <div className="animate-pulse">
          <svg className="w-5 h-5 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        </div>
        <span className="text-sm text-yellow-500 font-medium">Reconnecting...</span>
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
    <div className="flex items-center space-x-2" title={`Connection quality: ${qualityText}`}>
      {qualityIndicator}
      <span className={`text-sm font-medium ${qualityColor}`}>{qualityText}</span>
    </div>
  );
};

export default ConnectionQualityIndicator;