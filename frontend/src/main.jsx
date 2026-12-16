import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './styles/index.css';

// Mount the React application into the <div id="root"> element in index.html
createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* BrowserRouter enables client-side routing across future pages */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
