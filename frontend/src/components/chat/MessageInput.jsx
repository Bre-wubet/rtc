/**
 * MessageInput Component
 * Input field for sending messages with typing indicators and media support
 */
import { useState, useRef, useEffect } from 'react';
import useSocketStore from '../../store/useSocketStore';
import useAuthStore from '../../store/useAuthStore';
import { SOCKET_EVENTS } from '../../utils/constants';

const MessageInput = ({ 
  onSend, 
  onMediaSend,
  roomId,
  placeholder = 'Type a message...' 
}) => {
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  
  const { emit } = useSocketStore();
  const { user } = useAuthStore();

  // Handle typing indicator
  const handleTyping = () => {
    if (!isTyping && roomId) {
      setIsTyping(true);
      emit(SOCKET_EVENTS.TYPING_START || 'typing_start', { 
        roomId, 
        userId: user?.id,
        username: user?.username 
      });
    }

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set new timeout to stop typing
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      if (roomId) {
        emit(SOCKET_EVENTS.TYPING_STOP || 'typing_stop', { 
          roomId, 
          userId: user?.id 
        });
      }
    }, 2000);
  };

  const handleMessageChange = (e) => {
    setMessage(e.target.value);
    handleTyping();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Stop typing indicator
    if (isTyping && roomId) {
      emit(SOCKET_EVENTS.TYPING_STOP || 'typing_stop', { 
        roomId, 
        userId: user?.id 
      });
      setIsTyping(false);
    }
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Send file if selected
    if (selectedFile && onMediaSend) {
      onMediaSend(selectedFile, message.trim());
      setSelectedFile(null);
      setFilePreview(null);
      setMessage('');
      return;
    }

    // Send text message
    if (message.trim() && onSend) {
      onSend(message.trim());
      setMessage('');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      
      // Create preview for images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setFilePreview(reader.result);
        };
        reader.readAsDataURL(file);
      } else {
        setFilePreview(null);
      }
    }
  };

  const clearFile = () => {
    setSelectedFile(null);
    setFilePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (isTyping && roomId) {
        emit(SOCKET_EVENTS.TYPING_STOP || 'typing_stop', { 
          roomId, 
          userId: user?.id 
        });
      }
    };
  }, []);

  return (
    <form onSubmit={handleSubmit} className="p-4 border-t bg-white">
      {/* File Preview */}
      {selectedFile && (
        <div className="mb-3 p-3 bg-gray-50 rounded-lg flex items-center gap-3">
          {filePreview && (
            <img src={filePreview} alt="Preview" className="w-16 h-16 object-cover rounded" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">{selectedFile.name}</p>
            <p className="text-xs text-gray-500">{(selectedFile.size / 1024).toFixed(2)} KB</p>
          </div>
          <button
            type="button"
            onClick={clearFile}
            className="p-1 hover:bg-gray-200 rounded transition-colors"
          >
            <svg className="w-5 h-5 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>
      )}

      {/* Input Area */}
      <div className="flex items-end gap-2">
        {/* File Upload Button */}
        <input
          ref={fileInputRef}
          id={`message-file-${roomId || 'default'}`}
          name="messageFile"
          type="file"
          onChange={handleFileSelect}
          className="hidden"
          accept="image/*,video/*,.pdf,.doc,.docx,.txt"
          aria-label="Attach file to message"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
          title="Attach file"
          aria-label="Attach file"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"
            />
          </svg>
        </button>

        {/* Text Input */}
        <input
          ref={inputRef}
          id={`message-input-${roomId || 'default'}`}
          name="message"
          type="text"
          value={message}
          onChange={handleMessageChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          aria-label="Message input"
        />

        {/* Send Button */}
        <button
          type="submit"
          disabled={!message.trim() && !selectedFile}
          className={`px-6 py-2 rounded-lg transition-colors ${
            message.trim() || selectedFile
              ? 'bg-blue-600 text-white hover:bg-blue-700'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
          </svg>
        </button>
      </div>
    </form>
  );
};

export default MessageInput;

