/**
 * ChatMessage Component
 * Individual chat message
 */
import { clsx } from 'clsx';
import Avatar from '../shared/Avatar.jsx';
import { formatRelativeTime } from '../../utils/formatTime.js';

const ChatMessage = ({ message, isOwn = false }) => {
  const { sender, content, sentAt, type } = message;

  return (
    <div
      className={clsx('flex items-start space-x-2', isOwn && 'flex-row-reverse space-x-reverse')}
    >
      <Avatar
        src={sender?.avatarUrl}
        name={sender?.username}
        size="sm"
        status={sender?.status}
      />

      <div className={clsx('flex-1', isOwn && 'flex flex-col items-end')}>
        <div
          className={clsx(
            'inline-block px-4 py-2 rounded-lg max-w-xs',
            isOwn
              ? 'bg-blue-600 text-white'
              : 'bg-gray-200 text-gray-900'
          )}
        >
          <p className="text-sm">{content}</p>
        </div>
        <span className="text-xs text-gray-500 mt-1">
          {formatRelativeTime(sentAt)}
        </span>
      </div>
    </div>
  );
};

export default ChatMessage;

