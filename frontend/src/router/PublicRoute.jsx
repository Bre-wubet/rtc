/**
 * PublicRoute Component
 * Redirects to dashboard if already authenticated
 */
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore.js';

const PublicRoute = ({ children }) => {
  const { isAuthenticated } = useAuthStore();

  return isAuthenticated ? <Navigate to="/dashboard" replace /> : children;
};

export default PublicRoute;

