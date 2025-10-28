/**
 * Header
 */
import { Link, useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/useAuthStore.js';
import useSocketStore from '../../store/useSocketStore.js';
import Avatar from '../shared/Avatar.jsx';
import Button from '../shared/Button.jsx';

const Header = ({ title }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { isConnected } = useSocketStore();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="bg-white border-b">
      <div className="max-w-7xl mx-auto w-full px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4 min-w-0">
          <Link to="/dashboard" className="font-bold text-gray-900 truncate">{title || 'WebRTC App'}</Link>
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-medium ${
              isConnected ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
            }`}
            title={isConnected ? 'Connected' : 'Disconnected'}
          >
            {isConnected ? 'Online' : 'Offline'}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={() => navigate('/rooms')}>Rooms</Button>
          <Button variant="secondary" onClick={() => navigate('/create-room')}>Create Room</Button>
          <div className="flex items-center gap-2">
            <Avatar src={user?.avatarUrl} name={user?.username} size="sm" status={user?.status || 'ONLINE'} />
            <span className="text-sm text-gray-700 max-w-[140px] truncate">{user?.username}</span>
          </div>
          <Button variant="ghost" onClick={handleLogout}>Logout</Button>
        </div>
      </div>
    </header>
  );
};

export default Header;


