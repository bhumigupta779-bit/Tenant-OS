import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { TenantProvider } from './context/TenantContext.jsx';
import App from './App.jsx';
import './styles/index.css';

// Mount the React application into the <div id="root"> element in index.html
createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* BrowserRouter enables client-side routing across pages */}
    <BrowserRouter>
      {/* TenantProvider loads tenant branding before rendering pages */}
      <TenantProvider>
        <App />
      </TenantProvider>
    </BrowserRouter>
  </StrictMode>
);
