/**
 * PrivateRoute Component
 * Protects routes that require authentication
 */
import { Navigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore.js';

const PrivateRoute = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

export default PrivateRoute;

