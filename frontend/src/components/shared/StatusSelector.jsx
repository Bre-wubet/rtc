/**
 * StatusSelector Component
 * Allows users to change their presence status
 */
import { useState, useRef, useEffect } from 'react';
import usePresenceStore, { PRESENCE_STATUS } from '../../store/usePresenceStore';
import useSocketStore from '../../store/useSocketStore';
import { SOCKET_EVENTS } from '../../utils/constants';

const StatusSelector = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [customMessage, setCustomMessage] = useState('');
  const dropdownRef = useRef(null);
  
  const { myStatus, myStatusMessage, setMyStatus, setMyStatusMessage } = usePresenceStore();
  const { emit } = useSocketStore();

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const statusOptions = [
    {
      value: PRESENCE_STATUS.ONLINE,
      label: 'Online',
      color: 'bg-green-500',
      icon: '●',
    },
    {
      value: PRESENCE_STATUS.AWAY,
      label: 'Away',
      color: 'bg-yellow-500',
      icon: '○',
    },
    {
      value: PRESENCE_STATUS.BUSY,
      label: 'Busy',
      color: 'bg-red-500',
      icon: '⊘',
    },
    {
      value: PRESENCE_STATUS.IDLE,
      label: 'Idle',
      color: 'bg-gray-400',
      icon: '◐',
    },
  ];

  const currentStatus = statusOptions.find((s) => s.value === myStatus) || statusOptions[0];

  const handleStatusChange = (status) => {
    setMyStatus(status);
    setIsOpen(false);
    
    // Emit status change via socket
    emit(SOCKET_EVENTS.PRESENCE_UPDATE || 'presence_update', {
      status,
      statusMessage: myStatusMessage,
    });
  };

  const handleMessageUpdate = () => {
    setMyStatusMessage(customMessage);
    
    // Emit status message update via socket
    emit(SOCKET_EVENTS.PRESENCE_UPDATE || 'presence_update', {
      status: myStatus,
      statusMessage: customMessage,
    });
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Status Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors"
        aria-label="Change status"
      >
        <span className={`w-3 h-3 rounded-full ${currentStatus.color}`} />
        <span className="text-sm font-medium">{currentStatus.label}</span>
        <svg
          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-64 bg-white rounded-lg shadow-lg border z-50">
          {/* Status Options */}
          <div className="p-2">
            <p className="text-xs font-semibold text-gray-500 uppercase px-2 mb-2">Set Status</p>
            {statusOptions.map((status) => (
              <button
                key={status.value}
                onClick={() => handleStatusChange(status.value)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-md hover:bg-gray-50 transition-colors ${
                  myStatus === status.value ? 'bg-blue-50' : ''
                }`}
              >
                <span className={`w-3 h-3 rounded-full ${status.color}`} />
                <span className="text-sm font-medium">{status.label}</span>
                {myStatus === status.value && (
                  <svg className="w-4 h-4 ml-auto text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                )}
              </button>
            ))}
          </div>

          {/* Custom Status Message */}
          <div className="border-t p-3">
            <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Custom Message</p>
            <div className="flex gap-2">
              <input
                id="status-custom-message"
                name="statusMessage"
                type="text"
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    handleMessageUpdate();
                  }
                }}
                placeholder={myStatusMessage || 'Set a status message...'}
                className="flex-1 px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                maxLength={100}
                autoComplete="off"
              />
              <button
                onClick={handleMessageUpdate}
                className="px-3 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors"
              >
                Set
              </button>
            </div>
            {myStatusMessage && (
              <p className="text-xs text-gray-500 mt-2 italic">&ldquo;{myStatusMessage}&rdquo;</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default StatusSelector;

