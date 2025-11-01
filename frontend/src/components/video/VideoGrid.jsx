/**
 * VideoGrid Component
 * Displays grid of video tiles
 */
import { clsx } from 'clsx';
import VideoTile from './VideoTile.jsx';

const VideoGrid = ({ participants = [], className, onTileClick }) => {
  const getGridCols = (count) => {
    if (count <= 1) return 'grid-cols-1';
    if (count === 2) return 'grid-cols-2 md:grid-cols-2';
    if (count <= 4) return 'grid-cols-2 md:grid-cols-2 lg:grid-cols-3';
    if (count <= 9) return 'grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4';
    return 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5';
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
        'grid gap-2 sm:gap-3 md:gap-4 h-full w-full content-start',
        getGridCols(participants.length),
        className
      )}
      style={{
        gridAutoRows: participants.length <= 4 ? '1fr' : 'minmax(200px, 1fr)',
      }}
    >
      {participants.map((participant, index) => {
        // Generate a truly unique key to prevent duplicates
        const userId = participant?.user?.id || participant.userId || participant.id;
        const uniqueKey = userId ? `user-${userId}` : `participant-${index}`;
        return (
          <VideoTile
            key={uniqueKey}
            participant={participant}
            onClick={onTileClick}
            className="w-full h-full"
          />
        );
      })}
    </div>
  );
};

export default VideoGrid;

