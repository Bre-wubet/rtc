/**
 * SocketBridge Component
 * Mounts global socket listeners app-wide so incoming calls/presence work anywhere
 */
import { useEffect } from 'react';
import { useSocket } from '../../hooks/useSocket.js';
import { usePresence } from '../../hooks/usePresence.js';

const SocketBridge = () => {
  // Initialize socket and register listeners globally
  const { socket } = useSocket();
  // Ensure presence listeners are also attached globally
  usePresence();

  useEffect(() => {
    // No UI; this component exists only to keep listeners registered
  }, [socket]);

  return null;
};

export default SocketBridge;


