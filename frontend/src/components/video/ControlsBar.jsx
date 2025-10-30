/**
 * ControlsBar Component
 * Video call controls (mute, video, leave, etc.)
 */
import { clsx } from 'clsx';

const ControlsBar = ({
  audioOn,
  videoOn,
  onToggleAudio,
  onToggleVideo,
  onHangUp,
  onShareScreen,
  onMoreOptions,
  onSwitchMic,
  onSwitchCamera,
  className,
  isReconnecting,
  connectionQuality,
}) => {
  return (
    <>
    <div
      className={clsx(
        'mx-auto w-auto max-w-[90vw] grid grid-flow-col auto-cols-max place-items-center gap-3 sm:gap-4 p-2.5 sm:p-3.5 rounded-2xl border border-white/10 bg-gray-900/80 shadow-lg backdrop-blur supports-[backdrop-filter]:bg-gray-900/60',
        'md:max-w-[70vw] lg:max-w-[60vw]',
        className
      )}
    >
      {/* Audio Toggle */}
      <button
        onClick={onToggleAudio}
        className={clsx(
          'w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-transparent',
          audioOn
            ? 'bg-white hover:bg-gray-200 active:scale-95'
            : 'bg-red-600 hover:bg-red-700 active:scale-95'
        )}
      >
        {audioOn ? (
          <svg className="w-6 h-6 text-gray-900" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.617.788L4.766 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.766l3.617-3.788a1 1 0 011.617.788zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.984 5.984 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.983 3.983 0 00-1.172-2.828 1 1 0 010-1.415z" />
          </svg>
        ) : (
          <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
              clipRule="evenodd"
            />
            <path
              fillRule="evenodd"
              d="M1.707 1.293a1 1 0 00-1.414 1.414L16.586 15l-3.293 3.293a1 1 0 101.414 1.414l4-4a1 1 0 000-1.414l-4-4a1 1 0 00-1.414 0L1.293 2.707a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        )}
      </button>

      {/* Video Toggle */}
      <button
        onClick={onToggleVideo}
        className={clsx(
          'w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-transparent',
          videoOn
            ? 'bg-white hover:bg-gray-200 active:scale-95'
            : 'bg-red-600 hover:bg-red-700 active:scale-95'
        )}
      >
        {videoOn ? (
          <svg className="w-6 h-6 text-gray-900" fill="currentColor" viewBox="0 0 20 20">
            <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
          </svg>
        ) : (
          <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        )}
      </button>

      {/* Share Screen (optional) */}
      {onShareScreen && (
        <button
          onClick={onShareScreen}
          className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white hover:bg-gray-200 active:scale-95 flex items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-400"
        >
          <svg className="w-6 h-6 text-gray-900" fill="currentColor" viewBox="0 0 20 20">
            <path d="M4 3a2 2 0 100 4h12a2 2 0 100-4H4z" />
            <path
              fillRule="evenodd"
              d="M3 8h14v7a2 2 0 01-2 2H5a2 2 0 01-2-2V8zm5 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      )}

      {/* More Options (optional) */}
      {onMoreOptions && (
        <button
          onClick={onMoreOptions}
          className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white hover:bg-gray-200 active:scale-95 flex items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-400"
        >
          <svg className="w-6 h-6 text-gray-900" fill="currentColor" viewBox="0 0 20 20">
            <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
          </svg>
        </button>
      )}

      {/* Hang Up */}
      <button
        onClick={onHangUp}
        className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-red-600 hover:bg-red-700 active:scale-95 flex items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-red-300"
      >
        <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
          <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
        </svg>
      </button>
    </div>
    {/* Device selectors */}
    <div className={clsx('mx-auto w-auto max-w-[90vw] md:max-w-[70vw] lg:max-w-[60vw] flex items-center gap-2 mt-3 px-1 pt-3 border-t border-white/10 text-gray-300')}
    >
      {onSwitchMic && (
        <button
          onClick={onSwitchMic}
          className="px-3 py-1.5 text-xs bg-white hover:bg-gray-100 rounded border border-gray-200 text-gray-900"
        >
          Switch Mic
        </button>
      )}
      {onSwitchCamera && (
        <button
          onClick={onSwitchCamera}
          className="px-3 py-1.5 text-xs bg-white hover:bg-gray-100 rounded border border-gray-200 text-gray-900"
        >
          Switch Camera
        </button>
      )}
      {/* Connection status */}
      <span className={clsx('ml-auto text-xs px-2 py-1 rounded',
        isReconnecting ? 'bg-yellow-100 text-yellow-800' :
        connectionQuality === 'poor' ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800')
      }>
        {isReconnecting ? 'Reconnecting…' : `Quality: ${connectionQuality}`}
      </span>
    </div>
    </>
  );
};

export default ControlsBar;

