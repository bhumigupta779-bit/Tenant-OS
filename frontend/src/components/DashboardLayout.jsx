import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Navbar from './Navbar.jsx';
import { DEMO_USER } from '../data/dashboardDemoData.js';
import '../styles/dashboard.css';

function DashboardLayout({
  children,
  user = DEMO_USER,
  searchQuery,
  onSearchChange,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [internalSearchQuery, setInternalSearchQuery] = useState('');
  const navigate = useNavigate();

  const activeSearchQuery =
    searchQuery !== undefined ? searchQuery : internalSearchQuery;
  const handleSearchChange = onSearchChange || setInternalSearchQuery;

  function handleLogout() {
    navigate('/login');
  }

  return (
    <div className="dashboard-shell">
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
      />

      <div className="dashboard-content-area">
        <Navbar
          user={user}
          searchQuery={activeSearchQuery}
          onSearchChange={handleSearchChange}
          onMenuToggle={() => setSidebarOpen((prev) => !prev)}
          onLogout={handleLogout}
        />

        <main className="dashboard-main">
          {children || (
            <Outlet
              context={{
                searchQuery: activeSearchQuery,
                setSearchQuery: handleSearchChange,
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
