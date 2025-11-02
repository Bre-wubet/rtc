/**
 * Router Configuration
 */
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import PrivateRoute from './PrivateRoute.jsx';
import PublicRoute from './PublicRoute.jsx';

// Pages
import Home from '../pages/Home.jsx';
import Login from '../pages/Login.jsx';
import Register from '../pages/Register.jsx';
import Dashboard from '../pages/Dashboard.jsx';
import Room from '../pages/Room.jsx';
import CreateRoom from '../pages/CreateRoom.jsx';
import VoiceCallPage from '../pages/VoiceCallPage.jsx';
import VideoCallPage from '../pages/VideoCallPage.jsx';
import ChatRoomPage from '../pages/ChatRoomPage.jsx';

const AppRouter = ({ children }) => {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <PublicRoute>
              <Home />
            </PublicRoute>
          }
        />
        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicRoute>
              <Register />
            </PublicRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <PrivateRoute>
              <Dashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/create-room"
          element={
            <PrivateRoute>
              <CreateRoom />
            </PrivateRoute>
          }
        />
        <Route
          path="/room/:roomId"
          element={
            <PrivateRoute>
              <Room />
            </PrivateRoute>
          }
        />
        <Route
          path="/call/voice/:roomId"
          element={
            <PrivateRoute>
              <VoiceCallPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/call/video/:roomId"
          element={
            <PrivateRoute>
              <VideoCallPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/chat/:roomId"
          element={
            <PrivateRoute>
              <ChatRoomPage />
            </PrivateRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {children}
    </BrowserRouter>
  );
};

export default AppRouter;

