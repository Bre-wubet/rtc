# WebRTC Frontend

Modern React frontend with Zustand, Socket.IO, and WebRTC for real-time communication.

## 🚀 Features

- **Authentication** - Login, Register, and Profile Management
- **Real-time Communication** - Socket.IO for signaling and WebRTC for media
- **Video & Voice Calls** - Full WebRTC peer-to-peer and SFU support
- **Chat Messaging** - Real-time chat with Socket.IO
- **State Management** - Zustand with persistence
- **Modern UI** - Tailwind CSS with responsive design
- **Type Safety** - PropTypes and JSDoc comments

## 📁 Folder Structure

```
frontend/
├── src/
│   ├── api/              # API handlers (axios)
│   │   ├── axios.js
│   │   ├── authApi.js
│   │   ├── roomApi.js
│   │   ├── messageApi.js
│   │   └── presenceApi.js
│   │
│   ├── store/            # Zustand state management
│   │   ├── useAuthStore.js
│   │   ├── useSocketStore.js
│   │   ├── usePeerStore.js
│   │   ├── useChatStore.js
│   │   ├── usePresenceStore.js
│   │   ├── useMediaStore.js
│   │   ├── useThemeStore.js
│   │   └── index.js
│   │
│   ├── hooks/            # Custom React hooks
│   │   ├── useSocket.js
│   │   ├── useWebRTC.js
│   │   ├── useMediaStream.js
│   │   ├── useChat.js
│   │   └── usePresence.js
│   │
│   ├── components/
│   │   ├── video/        # Video call components
│   │   ├── chat/         # Chat components
│   │   ├── call/         # Call initiation
│   │   └── shared/       # Shared components
│   │
│   ├── pages/            # Page components
│   │   ├── Home.jsx
│   │   ├── Login.jsx
│   │   ├── Register.jsx
│   │   ├── Dashboard.jsx
│   │   └── Room.jsx
│   │
│   ├── router/           # React Router
│   │   ├── index.jsx
│   │   ├── PrivateRoute.jsx
│   │   └── PublicRoute.jsx
│   │
│   ├── utils/            # Utility functions
│   │   ├── storage.js
│   │   ├── formatTime.js
│   │   ├── permissions.js
│   │   ├── mediaDevices.js
│   │   └── constants.js
│   │
│   ├── App.jsx           # Main app component
│   ├── main.jsx          # Entry point
│   └── index.css         # Global styles
│
├── public/
├── package.json
├── vite.config.js
└── tailwind.config.js
```

## 🛠️ Installation

1. **Install dependencies**
```bash
cd frontend
npm install
```

2. **Setup environment**
```bash
cp .env.example .env
# Edit .env with your backend URL
```

3. **Start development server**
```bash
npm run dev
```

## 📦 Dependencies

- **React 19** - UI framework
- **React Router 6** - Routing
- **Zustand 5** - State management
- **Socket.IO Client** - Real-time communication
- **Axios** - HTTP client
- **Tailwind CSS** - Styling

## 🔧 Key Features

### State Management (Zustand)

#### `useAuthStore`
- User authentication
- Token management
- Login/logout
- Profile updates

#### `useSocketStore`
- Socket.IO connection
- Real-time event handling
- Message sending

#### `usePeerStore`
- WebRTC peer connections
- Media stream management
- Remote streams tracking

#### `useChatStore`
- Message storage
- Unread counts
- Typing indicators

#### `usePresenceStore`
- Online/offline status
- User presence tracking

#### `useMediaStore`
- Audio/video toggles
- Device selection
- Media permissions

#### `useThemeStore`
- Dark/light mode
- Theme persistence

### Custom Hooks

- **`useSocket`** - Socket.IO connection and events
- **`useWebRTC`** - WebRTC peer connections and signaling
- **`useMediaStream`** - User media streams (mic/camera)
- **`useChat`** - Chat functionality
- **`usePresence`** - User presence

### Components

#### Video
- `VideoGrid` - Grid layout for video tiles
- `VideoTile` - Individual participant video
- `ControlsBar` - Call controls (mute, video, leave)
- `DeviceSelector` - Choose microphone/camera

#### Chat
- `ChatPanel` - Main chat interface
- `ChatMessage` - Individual message
- `MessageInput` - Message input field
- `TypingIndicator` - Shows who's typing

#### Call
- `VoiceCallButton` - Start voice call
- `VideoCallButton` - Start video call
- `CallModal` - Incoming call modal
- `CallTimer` - Call duration display

#### Shared
- `Button` - Reusable button
- `Avatar` - User avatar
- `Loader` - Loading spinner
- `Modal` - Modal dialog

## 🚦 Usage

### Authentication
```jsx
import { useAuthStore } from './store/useAuthStore';

const { login, user, isAuthenticated } = useAuthStore();
```

### Socket Connection
```jsx
import { useSocket } from './hooks/useSocket';

const { sendMessage, joinRoom, isConnected } = useSocket();
```

### WebRTC
```jsx
import { useWebRTC } from './hooks/useWebRTC';

const { localStream, sendOffer, peers } = useWebRTC(roomId);
```

### Media Stream
```jsx
import { useMediaStream } from './hooks/useMediaStream';

const { localStream, audioOn, videoOn, toggleAudio, toggleVideo } = useMediaStream();
```

## 🔐 Environment Variables

```env
# API Configuration
VITE_API_URL=http://localhost:5000

# Socket.IO Configuration
VITE_SOCKET_URL=http://localhost:5000
```

## 📱 Pages

- `/` - Home page
- `/login` - Login page
- `/register` - Register page
- `/dashboard` - User dashboard
- `/room/:roomId` - Video call room

## 🎨 Styling

- **Tailwind CSS** for utility-first styling
- **Responsive design** - Mobile-first approach
- **Dark mode** support via `useThemeStore`
- **Custom utilities** - See `index.css`

## 🔌 API Integration

The frontend connects to the backend via:
- **REST API** - HTTP endpoints for auth, rooms, messages
- **Socket.IO** - Real-time events for signaling and chat
- **WebRTC** - Peer-to-peer media connections

## 🚧 Roadmap

- [ ] Screen sharing
- [ ] File transfer
- [ ] Call recording
- [ ] Push notifications
- [ ] Mobile app (React Native)

## 📄 License

MIT
