/**
 * VideoTile Component
 * Individual video tile for a participant
 */
import { useEffect, useRef } from 'react';
import { clsx } from 'clsx';
import Avatar from '../shared/Avatar.jsx';

const VideoTile = ({ participant, onClick, className }) => {
  const videoRef = useRef(null);
  const { userId, stream, isMuted, videoOff, name, avatarUrl } = participant;

  // Set video stream
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div
      className={clsx(
        'relative rounded-xl overflow-hidden bg-gray-900 aspect-video cursor-pointer group hover:shadow-lg hover:ring-1 hover:ring-white/10 transition-all',
        className
      )}
      onClick={() => onClick && onClick(participant)}
    >
      {/* Video or placeholder */}
      {videoOff || !stream ? (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
          <Avatar
            src={avatarUrl}
            name={name}
            size="xl"
            className="text-white"
          />
        </div>
      ) : (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isMuted}
          className="w-full h-full object-cover"
        />
      )}

      {/* User info overlay */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-2 sm:p-3">
        <div className="flex items-center space-x-2">
          <Avatar
            src={avatarUrl}
            name={name}
            size="sm"
            status={participant.status || 'ONLINE'}
          />
          <div className="flex-1 min-w-0">
            <p className="text-white text-xs sm:text-sm font-medium truncate">{name}</p>
            {isMuted && (
              <p className="text-white/70 text-[10px] sm:text-xs">Muted</p>
            )}
          </div>

          {/* Status indicators */}
          <div className="flex items-center space-x-1">
            {isMuted && (
              <svg
                className="w-4 h-4 text-white"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.617.788L4.766 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.766l3.617-3.788a1 1 0 011.617.788zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.984 5.984 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.983 3.983 0 00-1.172-2.828 1 1 0 010-1.415z"
                  clipRule="evenodd"
                />
              </svg>
            )}
            {videoOff && (
              <svg
                className="w-4 h-4 text-white"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
              </svg>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoTile;

