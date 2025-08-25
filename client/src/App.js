// theme
import ThemeProvider from './theme';
import Router from './routes'
import { WebSocketProvider } from './websocket/WebSocketProvider';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

function App() {
  return (
    <ThemeProvider>
      <WebSocketProvider>
        <Router />
        <ToastContainer
          position="top-right"
          autoClose={5000}
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
        />
      </WebSocketProvider>
    </ThemeProvider>
  );
}

export default App;
