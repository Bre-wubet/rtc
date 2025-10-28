/**
 * AppLayout
 * Reusable application shell with Header and Sidebar
 */
import Header from './Header.jsx';
import Sidebar from './Sidebar.jsx';
import CallModal from '../call/CallModal.jsx';

const AppLayout = ({ children, hideSidebar = false, fullBleed = false, title }) => {
  return (
    <div className="min-h-screen bg-gray-50 flex">
      {!hideSidebar && !fullBleed && (
        <aside className="hidden md:block w-64 border-r bg-white">
          <Sidebar />
        </aside>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {!fullBleed && (
          <Header title={title} />
        )}

        <main className={fullBleed ? 'flex-1 min-w-0' : 'flex-1 min-w-0 max-w-7xl mx-auto w-full px-4 py-6'}>
          {children}
        </main>

        {/* Global incoming call modal */}
        <CallModal />
      </div>
    </div>
  );
};

export default AppLayout;


