/**
 * Sidebar
 */
import { NavLink } from 'react-router-dom';

const NavItem = ({ to, children }) => (
  <NavLink
    to={to}
    className={({ isActive }) =>
      `flex items-center px-4 py-2 text-sm rounded-md hover:bg-gray-100 ${
        isActive ? 'bg-gray-100 text-gray-900' : 'text-gray-700'
      }`
    }
  >
    {children}
  </NavLink>
);

const Sidebar = () => {
  return (
    <div className="h-full flex flex-col">
      <div className="px-4 py-3 border-b">
        <div className="font-semibold text-gray-900">Navigation</div>
      </div>
      <nav className="p-2 space-y-1">
        <NavItem to="/dashboard">Dashboard</NavItem>
        <NavItem to="/rooms">Rooms</NavItem>
        <NavItem to="/create-room">Create Room</NavItem>
        <NavItem to="/">Home</NavItem>
      </nav>
      <div className="mt-auto p-3 text-xs text-gray-500">
        v1.0 · WebRTC System
      </div>
    </div>
  );
};

export default Sidebar;


