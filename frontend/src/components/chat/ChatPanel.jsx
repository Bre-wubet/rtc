/**
 * ChatPanel Component
 * Main chat interface with messages and input
 */
import { useEffect, useRef } from 'react';
import ChatMessage from './ChatMessage.jsx';
import MessageInput from './MessageInput.jsx';
import TypingIndicator from './TypingIndicator.jsx';
import useChatStore from '../../store/useChatStore.js';

const ChatPanel = ({ roomId, onSendMessage, onSendMedia, typingUsers = [] }) => {
  const { getRoomMessages } = useChatStore();
  const messages = getRoomMessages(roomId);
  const messagesEndRef = useRef(null);

  // Debug logging
  useEffect(() => {
    console.log('[ChatPanel] Messages for room:', roomId, 'count:', messages.length, messages);
  }, [messages, roomId]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="flex flex-col bg-white min-h-0 h-full">
      {/* Messages */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain scroll-smooth p-3 sm:p-4 space-y-3 sm:space-y-4">
        {messages.map((message) => (
          <ChatMessage key={message.id} message={message} showReadReceipts />
        ))}
        <TypingIndicator users={typingUsers} />
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t sticky bottom-0 bg-white p-2 sm:p-3">
        <MessageInput onSend={onSendMessage} onMediaSend={onSendMedia} roomId={roomId} />
      </div>
    </div>
  );
};

export default ChatPanel;

