/**
 * Home Page
 * Landing page
 */
import { Link } from 'react-router-dom';
import Button from '../components/shared/Button.jsx';
import AppLayout from '../components/layout/AppLayout.jsx';

const Home = () => {
  return (
    <AppLayout hideSidebar title="Welcome">
      <div className="min-h-[60vh] bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center">
        <div className="text-center text-white px-4">
          <h1 className="text-5xl font-bold mb-4">WebRTC System</h1>
          <p className="text-xl mb-8">Real-time communication made easy</p>
          <div className="space-x-4">
            <Link to="/login">
              <Button variant="secondary">Login</Button>
            </Link>
            <Link to="/register">
              <Button variant="secondary">Register</Button>
            </Link>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default Home;

