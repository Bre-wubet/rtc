import { useEffect, useRef } from 'react';
import ChatMessage from './ChatMessage.jsx';
import MessageInput from './MessageInput.jsx';
import TypingIndicator from './TypingIndicator.jsx';
import useChatStore from '../../store/useChatStore.js';
import { shallow } from 'zustand/shallow';
import React from 'react';

// Empty array constant to prevent new array creation on each selector call
const EMPTY_ARRAY = [];

const ChatPanel = ({ roomId, onSendMessage, onSendMedia, typingUsers = [] }) => {
  const messages = useChatStore(
    (state) => state.messages[roomId] || EMPTY_ARRAY,
    shallow
  );

  const messagesEndRef = useRef(null);

  // Debug log (only when count actually changes - use ref to track previous)
  const prevCountRef = useRef(-1);
  useEffect(() => {
    if (prevCountRef.current !== messages.length) {
      prevCountRef.current = messages.length;
      console.log(`[ChatPanel] Messages for room: ${roomId} count: ${messages.length}`, messages);
    }
  }, [roomId, messages.length]); // Don't include messages array itself to avoid re-running

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  return (
    <div className="flex flex-col bg-white min-h-0 h-full">
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain scroll-smooth p-3 sm:p-4 space-y-3 sm:space-y-4">
        {messages.map((message) => (
          <ChatMessage key={message.id} message={message} showReadReceipts />
        ))}
        <TypingIndicator users={typingUsers} />
        <div ref={messagesEndRef} />
      </div>

      <div className="border-t sticky bottom-0 bg-white p-2 sm:p-3">
        <MessageInput onSend={onSendMessage} onMediaSend={onSendMedia} roomId={roomId} />
      </div>
    </div>
  );
};

// Memoize component - messages come from store, so we only care about prop changes
export default React.memo(ChatPanel);
