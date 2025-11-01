import { useEffect, useRef, useMemo } from 'react';
import ChatMessage from './ChatMessage.jsx';
import MessageInput from './MessageInput.jsx';
import TypingIndicator from './TypingIndicator.jsx';
import useChatStore from '../../store/useChatStore.js';
import React from 'react';

// Stable empty array reference to prevent unnecessary re-renders
const EMPTY_ARRAY = [];

const ChatPanel = ({ roomId, onSendMessage, onSendMedia, typingUsers = [] }) => {
  // Get messages for this room using stable selector
  const messages = useChatStore(
    (state) => {
      const roomMessages = state.messages[roomId];
      return Array.isArray(roomMessages) && roomMessages.length > 0 ? roomMessages : EMPTY_ARRAY;
    }
  );

  // Memoize messages array reference using message IDs to detect actual changes
  const messageIds = useMemo(() => messages.map(m => m.id).join(','), [messages]);
  const stableMessages = useMemo(() => messages, [messageIds]);

  const messagesEndRef = useRef(null);
  const prevMessageIdsRef = useRef(messageIds);

  // Auto-scroll only when message IDs actually change (new messages added)
  useEffect(() => {
    if (prevMessageIdsRef.current !== messageIds) {
      prevMessageIdsRef.current = messageIds;
      // Use requestAnimationFrame to ensure DOM is updated
      requestAnimationFrame(() => {
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 50);
      });
    }
  }, [messageIds]);

  // Memoize message list to prevent unnecessary re-renders
  const messageElements = useMemo(() => {
    return stableMessages.map((message) => (
      <ChatMessage key={message.id} message={message} showReadReceipts />
    ));
  }, [stableMessages]);

  return (
    <div className="flex flex-col bg-white min-h-0 h-full">
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain scroll-smooth p-3 sm:p-4 space-y-3 sm:space-y-4">
        {messageElements}
        <TypingIndicator users={typingUsers} />
        <div ref={messagesEndRef} />
      </div>

      <div className="border-t sticky bottom-0 bg-white p-2 sm:p-3">
        <MessageInput onSend={onSendMessage} onMediaSend={onSendMedia} roomId={roomId} />
      </div>
    </div>
  );
};

// Memoize component with proper comparison function
export default React.memo(ChatPanel, (prevProps, nextProps) => {
  return (
    prevProps.roomId === nextProps.roomId &&
    prevProps.onSendMessage === nextProps.onSendMessage &&
    prevProps.onSendMedia === nextProps.onSendMedia &&
    prevProps.typingUsers?.length === nextProps.typingUsers?.length
  );
});
