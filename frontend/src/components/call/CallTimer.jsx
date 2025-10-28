/**
 * CallTimer Component
 * Displays call duration
 */
import { useEffect, useState } from 'react';
import { formatTime } from '../../utils/formatTime.js';

const CallTimer = ({ startTime }) => {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      const diff = Math.floor((Date.now() - new Date(startTime)) / 1000);
      setElapsed(diff);
    }, 1000);

    return () => clearInterval(interval);
  }, [startTime]);

  return (
    <div className="text-center">
      <p className="text-sm text-gray-600">Call Duration</p>
      <p className="text-2xl font-bold text-blue-600">{formatTime(elapsed)}</p>
    </div>
  );
};

export default CallTimer;

