/**
 * App Component
 * Main application entry point
 */
import AppRouter from './router/index.jsx';
import ToastNotification from './components/shared/ToastNotification.jsx';
import CallModal from './components/call/CallModal.jsx';

function App() {
  return (
    <>
      <AppRouter />
      <ToastNotification />
      <CallModal />
    </>
  );
}

export default App;