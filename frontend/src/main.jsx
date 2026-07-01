import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Bootstrap 5 + icons
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';

// Toast notifications
import 'react-toastify/dist/ReactToastify.css';

// App theme (after Bootstrap so it can override)
import './index.css';

import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
