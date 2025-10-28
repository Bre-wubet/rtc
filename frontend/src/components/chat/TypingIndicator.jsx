/**
 * TypingIndicator Component
 * Shows when someone is typing
 */
const TypingIndicator = ({ users = [] }) => {
  if (users.length === 0) return null;

  return (
    <div className="flex items-center space-x-2 text-gray-500 text-sm italic">
      <span>
        {users.length === 1
          ? `${users[0]} is typing...`
          : `${users.length} people are typing...`}
      </span>
      <div className="flex space-x-1">
        <div className="w-1 h-1 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
        <div className="w-1 h-1 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
        <div className="w-1 h-1 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
    </div>
  );
};

export default TypingIndicator;

