/**
 * ChatMessage Component
 * Individual chat message with support for text, images, files, and read receipts
 */
import { clsx } from 'clsx';
import { useState } from 'react';
import Avatar from '../shared/Avatar.jsx';
import { formatRelativeTime } from '../../utils/formatTime.js';
import useChatStore from '../../store/useChatStore';
import useAuthStore from '../../store/useAuthStore';
import { MESSAGE_TYPE } from '../../utils/constants';

// Empty array constant to prevent new array creation on each selector call
const EMPTY_ARRAY = [];

const ChatMessage = ({ message, showReadReceipts = false }) => {
  const { sender, content, sentAt, type = MESSAGE_TYPE.TEXT, mediaUrl, fileName, fileSize } = message;
  const [imageError, setImageError] = useState(false);
  
  const { user } = useAuthStore();
  // Get readReceipts directly via selector instead of destructuring the store
  const readReceipts = useChatStore((state) => state.readReceipts[message.id] || EMPTY_ARRAY);
  
  const isOwn = sender?.id === user?.id;
  const readBy = showReadReceipts ? readReceipts : [];
  const isRead = readBy.length > 0;

  const renderMessageContent = () => {
    switch (type) {
      case MESSAGE_TYPE.IMAGE:
        return (
          <div className="max-w-sm">
            {!imageError ? (
              <img
                src={mediaUrl || content}
                alt="Shared image"
                className="rounded-lg max-h-64 w-full object-cover cursor-pointer hover:opacity-90 transition-opacity"
                onClick={() => window.open(mediaUrl || content, '_blank')}
                onError={() => setImageError(true)}
              />
            ) : (
              <div className="p-4 bg-gray-100 rounded-lg">
                <p className="text-sm text-gray-600">Image failed to load</p>
              </div>
            )}
            {content && content !== mediaUrl && (
              <p className="text-sm mt-2">{content}</p>
            )}
          </div>
        );

      case MESSAGE_TYPE.FILE:
        return (
          <a
            href={mediaUrl || content}
            download={fileName}
            className="flex items-center gap-3 p-3 bg-white bg-opacity-20 rounded-lg hover:bg-opacity-30 transition-colors"
          >
            {/* File icon */}
            <div className={clsx(
              'w-10 h-10 rounded-lg flex items-center justify-center',
              isOwn ? 'bg-blue-500' : 'bg-gray-400'
            )}>
              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            
            {/* File info */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{fileName || 'File'}</p>
              {fileSize && (
                <p className={clsx(
                  'text-xs',
                  isOwn ? 'text-blue-100' : 'text-gray-500'
                )}>
                  {(fileSize / 1024).toFixed(2)} KB
                </p>
              )}
            </div>
            
            {/* Download icon */}
            <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </a>
        );

      case MESSAGE_TYPE.SYSTEM:
        return (
          <p className="text-sm italic text-center text-gray-600">{content}</p>
        );

      default: // TEXT
        return <p className="text-sm whitespace-pre-wrap break-words">{content}</p>;
    }
  };

  // System messages render differently
  if (type === MESSAGE_TYPE.SYSTEM) {
    return (
      <div className="flex justify-center my-2">
        <div className="px-3 py-1 bg-gray-100 rounded-full">
          {renderMessageContent()}
        </div>
      </div>
    );
  }

  return (
    <div
      className={clsx(
        'flex items-start gap-2 group',
        isOwn && 'flex-row-reverse'
      )}
    >
      {/* Avatar */}
      <Avatar
        src={sender?.avatarUrl}
        name={sender?.username || sender?.name}
        size="sm"
        status={sender?.status}
        className="flex-shrink-0"
      />

      {/* Message Content */}
      <div className={clsx('flex-1 max-w-md', isOwn && 'flex flex-col items-end')}>
        {/* Sender name (for group chats) */}
        {!isOwn && (
          <p className="text-xs font-medium text-gray-700 mb-1 px-1">
            {sender?.username || sender?.name}
          </p>
        )}
        
        {/* Message bubble */}
        <div
          className={clsx(
            'inline-block px-4 py-2 rounded-lg',
            isOwn
              ? 'bg-blue-600 text-white rounded-tr-sm'
              : 'bg-gray-100 text-gray-900 rounded-tl-sm'
          )}
        >
          {renderMessageContent()}
        </div>
        
        {/* Timestamp and read receipts */}
        <div className={clsx(
          'flex items-center gap-2 mt-1 px-1',
          isOwn && 'flex-row-reverse'
        )}>
          <span className="text-xs text-gray-500">
            {formatRelativeTime(sentAt)}
          </span>
          
          {/* Read receipt indicator (only for own messages) */}
          {isOwn && showReadReceipts && (
            <div className="flex items-center" title={isRead ? `Read by ${readBy.length} people` : 'Sent'}>
              {isRead ? (
                // Double check mark for read
                <svg className="w-4 h-4 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                  <path
                    fillRule="evenodd"
                    d="M14.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-2-2a1 1 0 011.414-1.414L6 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                    opacity="0.6"
                  />
                </svg>
              ) : (
                // Single check mark for sent
                <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatMessage;

