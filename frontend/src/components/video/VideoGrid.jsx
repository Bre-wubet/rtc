/**
 * VideoGrid Component
 * Displays grid of video tiles
 */
import { clsx } from 'clsx';
import VideoTile from './VideoTile.jsx';

const VideoGrid = ({ participants = [], className, onTileClick }) => {
  const getGridCols = (count) => {
    if (count === 1) return 'grid-cols-1';
    if (count === 2) return 'grid-cols-2';
    if (count <= 4) return 'grid-cols-2';
    if (count <= 9) return 'grid-cols-3';
    return 'grid-cols-4';
  };

  if (participants.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-500">No participants</p>
      </div>
    );
  }

  return (
    <div
      className={clsx(
        'grid gap-4 h-full w-full',
        getGridCols(participants.length),
        className
      )}
    >
      {participants.map((participant, index) => (
        <VideoTile
          key={participant?.user?.id || participant.userId || participant.id || `p-${index}`}
          participant={participant}
          onClick={onTileClick}
        />
      ))}
    </div>
  );
};

export default VideoGrid;

