/**
 * TypingIndicator Component
 * Shows when someone is typing
 */
import Avatar from '../shared/Avatar';

const TypingIndicator = ({ users = [], userObjects = [] }) => {
  if (users.length === 0 && userObjects.length === 0) return null;

  // If we have user objects with more detail, use them
  const displayUsers = userObjects.length > 0 ? userObjects : users;
  
  const getUserName = (user) => {
    if (typeof user === 'string') return user;
    return user.username || user.name || 'Someone';
  };

  const getTypingText = () => {
    if (displayUsers.length === 1) {
      return `${getUserName(displayUsers[0])} is typing`;
    } else if (displayUsers.length === 2) {
      return `${getUserName(displayUsers[0])} and ${getUserName(displayUsers[1])} are typing`;
    } else if (displayUsers.length === 3) {
      return `${getUserName(displayUsers[0])}, ${getUserName(displayUsers[1])}, and ${getUserName(displayUsers[2])} are typing`;
    } else {
      return `${displayUsers.length} people are typing`;
    }
  };

  return (
    <div className="flex items-center gap-2 px-2 py-1">
      {/* Show avatars if we have user objects */}
      {userObjects.length > 0 && userObjects.length <= 3 && (
        <div className="flex -space-x-2">
          {userObjects.slice(0, 3).map((user, index) => (
            <Avatar
              key={user.id || index}
              src={user.avatarUrl}
              name={getUserName(user)}
              size="xs"
              className="ring-2 ring-white"
            />
          ))}
        </div>
      )}
      
      {/* Typing text */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-600 italic">
          {getTypingText()}
        </span>
        
        {/* Animated dots */}
        <div className="flex gap-1">
          <div 
            className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" 
            style={{ animationDelay: '0ms', animationDuration: '1s' }} 
          />
          <div 
            className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" 
            style={{ animationDelay: '150ms', animationDuration: '1s' }} 
          />
          <div 
            className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" 
            style={{ animationDelay: '300ms', animationDuration: '1s' }} 
          />
        </div>
      </div>
    </div>
  );
};

export default TypingIndicator;

