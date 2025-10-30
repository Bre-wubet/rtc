/**
 * App Component
 * Main application entry point
 */
import AppRouter from './router/index.jsx';
import ToastNotification from './components/shared/ToastNotification.jsx';
import CallModal from './components/call/CallModal.jsx';
import SocketBridge from './components/system/SocketBridge.jsx';

function App() {
  return (
    <>
      <AppRouter>
        <SocketBridge />
        <ToastNotification />
        <CallModal />
      </AppRouter>
    </>
  );
}

export default App;