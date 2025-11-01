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
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-2 sm:p-3">
        <div className="flex items-center gap-2 sm:gap-3">
          <Avatar
            src={avatarUrl}
            name={name}
            size="sm"
            status={participant.status || 'ONLINE'}
            className="flex-shrink-0"
          />
          <div className="flex-1 min-w-0">
            <p className="text-white text-xs sm:text-sm font-medium truncate">{name || 'Unknown'}</p>
            <div className="flex items-center gap-2 mt-0.5">
              {isMuted && (
                <span className="inline-flex items-center gap-0.5 text-[10px] sm:text-xs text-white/80">
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.617.788L4.766 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.766l3.617-3.788a1 1 0 011.617.788zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.984 5.984 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.983 3.983 0 00-1.172-2.828 1 1 0 010-1.415z" clipRule="evenodd" />
                  </svg>
                  Muted
                </span>
              )}
              {videoOff && (
                <span className="inline-flex items-center gap-0.5 text-[10px] sm:text-xs text-white/80">
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                  </svg>
                  Camera off
                </span>
              )}
            </div>
          </div>

          {/* Status indicators - compact */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {isMuted && (
              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-red-600/90 flex items-center justify-center">
                <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.617.788L4.766 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.766l3.617-3.788a1 1 0 011.617.788zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.984 5.984 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.983 3.983 0 00-1.172-2.828 1 1 0 010-1.415z" clipRule="evenodd" />
                </svg>
              </div>
            )}
            {videoOff && !isMuted && (
              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gray-700/90 flex items-center justify-center">
                <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                </svg>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoTile;

