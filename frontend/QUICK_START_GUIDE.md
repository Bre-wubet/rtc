# Quick Start Guide - Frontend Enhancements

## 🚀 Overview
This guide helps you quickly understand and use the new frontend features added to the WebRTC Communication System.

---

## 📦 New Components

### 1. **ToastNotification** (Global)
Already added to `App.jsx` - no setup needed!
```javascript
// Usage anywhere in the app:
import useNotificationStore from './store/useNotificationStore';

const { success, error, warning, info } = useNotificationStore();

success('Operation completed!');
error('Something went wrong');
warning('Please check your connection');
info('New feature available');
```

### 2. **StatusSelector**
User status dropdown with 6 options.
```javascript
import StatusSelector from './components/shared/StatusSelector';

<StatusSelector />
```

### 3. **ParticipantList**
Show participants with live presence.
```javascript
import ParticipantList from './components/shared/ParticipantList';

<ParticipantList 
  participants={participants} 
  roomId={roomId} 
/>
```

### 4. **UserProfile**
User profile modal with avatar upload.
```javascript
import UserProfile from './components/shared/UserProfile';
import Modal from './components/shared/Modal';

const [showProfile, setShowProfile] = useState(false);

<Modal isOpen={showProfile} onClose={() => setShowProfile(false)}>
  <UserProfile onClose={() => setShowProfile(false)} />
</Modal>
```

---

## 🎯 Common Use Cases

### Show a Notification
```javascript
import useNotificationStore from './store/useNotificationStore';

const { 
  success, 
  error, 
  notifyIncomingCall,
  notifyUserJoined,
  notifyNewMessage 
} = useNotificationStore();

// Simple notifications
success('Saved successfully');
error('Failed to connect');

// Specific events
notifyIncomingCall(caller, 'VIDEO');
notifyUserJoined(user, 'Meeting Room');
notifyNewMessage(sender, message, 'General');
```

### Change User Status
```javascript
import usePresenceStore from './store/usePresenceStore';

const { setMyStatus, setMyStatusMessage, PRESENCE_STATUS } = usePresenceStore();

// Set status
setMyStatus(PRESENCE_STATUS.AWAY);
setMyStatus(PRESENCE_STATUS.BUSY);

// Set custom message
setMyStatusMessage('In a meeting until 3pm');
```

### Start Screen Sharing
```javascript
import useMediaStore from './store/useMediaStore';

const { screenSharing, startScreenShare, stopScreenShare, toggleScreenShare } = useMediaStore();

// Toggle screen sharing
await toggleScreenShare();

// Or manually control
if (!screenSharing) {
  await startScreenShare();
} else {
  await stopScreenShare();
}
```

### Send Media Messages
```javascript
import { MESSAGE_TYPE } from './utils/constants';

// In MessageInput component - already implemented!
<MessageInput 
  onSend={handleTextMessage}
  onMediaSend={handleMediaMessage}
  roomId={roomId}
/>

// Handler example
const handleMediaMessage = async (file, caption) => {
  // Upload file
  const formData = new FormData();
  formData.append('file', file);
  if (caption) formData.append('caption', caption);
  
  const response = await messageApi.uploadMedia(formData);
  
  // Send message with media URL
  sendMessage({
    type: file.type.startsWith('image/') ? MESSAGE_TYPE.IMAGE : MESSAGE_TYPE.FILE,
    mediaUrl: response.url,
    fileName: file.name,
    fileSize: file.size,
    content: caption
  });
};
```

### Track Typing Indicators
```javascript
// Automatic in MessageInput component!
// Socket events are emitted automatically:
// - 'typing_start' when user types
// - 'typing_stop' after 2 seconds of no typing

// To listen on backend:
socket.on('typing_start', ({ roomId, userId, username }) => {
  // Broadcast to room
  socket.to(roomId).emit('user_typing', { userId, username });
});

socket.on('typing_stop', ({ roomId, userId }) => {
  // Broadcast to room
  socket.to(roomId).emit('user_stopped_typing', { userId });
});
```

### Handle Read Receipts
```javascript
import useChatStore from './store/useChatStore';

const { 
  markMessageAsRead, 
  getReadReceipts,
  isMessageReadBy 
} = useChatStore();

// Mark message as read
markMessageAsRead(messageId, userId);

// Check if read
const readBy = getReadReceipts(messageId);
const isRead = isMessageReadBy(messageId, userId);

// In ChatMessage component - already implemented!
<ChatMessage message={message} showReadReceipts={true} />
```

### Monitor Connection Quality
```javascript
import usePeerStore from './store/usePeerStore';

const { 
  connectionQuality,  // 'excellent' | 'good' | 'fair' | 'poor'
  isReconnecting,
  peerConnectionStats 
} = usePeerStore();

// Already shown in CallControls!
<ConnectionQualityIndicator 
  quality={connectionQuality}
  isReconnecting={isReconnecting}
  stats={peerConnectionStats}
/>
```

---

## 🎨 Styling

### Available Animations
```css
/* In your components */
className="animate-slide-in-right"  /* Toast notifications */
className="animate-pulse-slow"      /* Subtle pulsing */
className="animate-bounce-subtle"   /* Gentle bounce */
```

### Status Colors
```javascript
// Use these for consistency:
ONLINE    → bg-green-500, text-green-700
AWAY      → bg-yellow-500, text-yellow-700
BUSY      → bg-red-500, text-red-700
IN_CALL   → bg-blue-500, text-blue-700
IDLE      → bg-gray-400, text-gray-600
OFFLINE   → bg-gray-500, text-gray-700
```

---

## 🔌 Socket Integration

### Events to Implement on Backend

```javascript
// Presence
socket.on('presence_update', ({ status, statusMessage }))
socket.emit('user_status_changed', { userId, status, statusMessage })

// Typing
socket.on('typing_start', ({ roomId, userId, username }))
socket.on('typing_stop', ({ roomId, userId }))
socket.emit('user_typing', { roomId, userId, username })
socket.emit('user_stopped_typing', { roomId, userId })

// Read Receipts
socket.on('message_read', ({ messageId, userId }))
socket.emit('message_read_receipt', { messageId, userId })

// Screen Sharing
socket.on('screen_share_start', ({ roomId, userId }))
socket.on('screen_share_stop', ({ roomId, userId }))
socket.emit('screen_share_started', { userId, user })
socket.emit('screen_share_stopped', { userId })

// Participants
socket.on('join_room', ({ roomId }))
socket.on('leave_room', ({ roomId }))
socket.emit('participant_joined', { roomId, user })
socket.emit('participant_left', { roomId, userId })
```

---

## 🛠️ Customization

### Notification Duration
```javascript
import useNotificationStore from './store/useNotificationStore';

const { addNotification } = useNotificationStore();

addNotification({
  type: 'SUCCESS',
  title: 'Custom Title',
  message: 'Custom message',
  duration: 10000, // 10 seconds
  sound: 'success',
  vibrate: true
});
```

### Disable Sounds/Vibration
```javascript
import useNotificationStore from './store/useNotificationStore';

const { setSoundEnabled, setVibrationEnabled } = useNotificationStore();

setSoundEnabled(false);  // Disable all sounds
setVibrationEnabled(false); // Disable vibration
```

### Custom Message Types
```javascript
// Add to constants.js
export const MESSAGE_TYPE = {
  TEXT: 'TEXT',
  IMAGE: 'IMAGE',
  FILE: 'FILE',
  VIDEO: 'VIDEO',    // Add this
  AUDIO: 'AUDIO',    // Add this
  LOCATION: 'LOCATION', // Add this
  SYSTEM: 'SYSTEM'
};

// Then handle in ChatMessage.jsx
case MESSAGE_TYPE.VIDEO:
  return <VideoPlayer src={mediaUrl} />;
```

---

## 📱 Mobile Considerations

### Touch-Optimized
All buttons and interactive elements have been sized for touch:
- Minimum 44x44px touch targets
- Adequate spacing between elements
- Hover states work on tap for mobile

### Responsive Breakpoints
```javascript
// Hidden on mobile
<div className="hidden md:block">
  <StatusSelector />
</div>

// Full width on mobile
<div className="w-full md:w-auto">
  // Content
</div>
```

---

## 🐛 Debugging

### Check Notification State
```javascript
import useNotificationStore from './store/useNotificationStore';

// In DevTools console:
useNotificationStore.getState().notifications
useNotificationStore.getState().soundEnabled
```

### Check Presence State
```javascript
import usePresenceStore from './store/usePresenceStore';

usePresenceStore.getState().onlineUsers
usePresenceStore.getState().userStatus
usePresenceStore.getState().myStatus
```

### Check Media State
```javascript
import useMediaStore from './store/useMediaStore';

useMediaStore.getState().screenSharing
useMediaStore.getState().availableDevices
useMediaStore.getState().selectedDevices
```

---

## ⚡ Performance Tips

1. **Lazy Load** heavy components:
```javascript
const UserProfile = lazy(() => import('./components/shared/UserProfile'));
```

2. **Debounce** frequent operations:
```javascript
const debouncedTyping = debounce(handleTyping, 300);
```

3. **Memoize** expensive calculations:
```javascript
const sortedParticipants = useMemo(
  () => participants.sort((a, b) => a.name.localeCompare(b.name)),
  [participants]
);
```

---

## 🎓 Best Practices

### 1. Always Clean Up
```javascript
useEffect(() => {
  const handler = () => { /* ... */ };
  socket.on('event', handler);
  
  return () => {
    socket.off('event', handler);
  };
}, []);
```

### 2. Handle Errors Gracefully
```javascript
try {
  await startScreenShare();
} catch (error) {
  console.error('Screen share failed:', error);
  error('Failed to start screen sharing');
}
```

### 3. Provide User Feedback
```javascript
const handleSave = async () => {
  setIsSaving(true);
  try {
    await saveProfile();
    success('Profile saved!');
  } catch (err) {
    error('Failed to save profile');
  } finally {
    setIsSaving(false);
  }
};
```

---

## 🚨 Common Issues

### Screen Sharing Not Working
- **Check browser support**: Chrome, Edge, Firefox (latest)
- **HTTPS required** (or localhost)
- **User permission** must be granted

### Notifications Not Showing
- **Check** if ToastNotification is in App.jsx
- **Verify** z-index (should be 50+)
- **Ensure** proper import of store

### Typing Indicators Not Updating
- **Verify** socket connection
- **Check** that TYPING_START/STOP events are emitted
- **Ensure** backend broadcasts to room

---

## 📞 Need Help?

Check the full documentation:
- `IMPROVEMENTS_SUMMARY.md` - Complete feature list
- Component files - Inline documentation
- Store files - Method descriptions

---

## 🎉 That's It!

You now have a fully-featured WebRTC communication system with:
✅ Notifications
✅ Screen Sharing
✅ Presence Management
✅ Typing Indicators
✅ Read Receipts
✅ Participant List
✅ Media Messages
✅ Call Management
✅ Connection Monitoring
✅ User Profiles

Happy coding! 🚀

