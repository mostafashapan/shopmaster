import { createRoot } from 'react-dom/client'
import './index.css'
import './i18n'
import App from './App.jsx'
import { Provider } from "react-redux";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './services/context/AuthContext';
import { ToastProvider } from './components/common/ToastContainer';
import {store} from '../src/redux/store.js'

const queryClient = new QueryClient();

createRoot(document.getElementById('root')).render(
  <ToastProvider>
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </QueryClientProvider>
    </Provider>
  </ToastProvider>,
)
