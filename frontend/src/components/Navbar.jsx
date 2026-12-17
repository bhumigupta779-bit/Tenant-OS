import { useEffect, useRef, useState } from 'react';
import { useTenant } from '../hooks/useTenant.js';
import NavIcon from './NavIcon.jsx';
import { DEMO_NOTIFICATIONS } from '../data/dashboardDemoData.js';

function Navbar({
  user,
  searchQuery = '',
  onSearchChange,
  onMenuToggle,
  onLogout,
}) {
  const { tenant } = useTenant();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const actionsRef = useRef(null);

  const unreadCount = DEMO_NOTIFICATIONS.filter((item) => item.unread).length;

  // Close dropdown menus when clicking outside the navbar actions area
  useEffect(() => {
    function handleOutsideClick(event) {
      if (actionsRef.current && !actionsRef.current.contains(event.target)) {
        setShowNotifications(false);
        setShowProfileMenu(false);
      }
    }

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="navbar-menu-btn"
          onClick={onMenuToggle}
          aria-label="Open navigation menu"
        >
          <NavIcon name="menu" size={20} />
        </button>

        <div className="navbar-company">
          <span className="navbar-company-label">Workspace</span>
          <span className="navbar-company-name">
            {tenant?.name || 'TenantOS'}
          </span>
        </div>
      </div>

      <div className="navbar-search">
        <span className="navbar-search-icon" aria-hidden="true">
          <NavIcon name="search" size={16} />
        </span>
        <input
          type="search"
          className="navbar-search-input"
          placeholder="Search projects, activity..."
          value={searchQuery}
          onChange={(event) => onSearchChange?.(event.target.value)}
          aria-label="Search workspace"
        />
      </div>

      <div className="navbar-actions" ref={actionsRef}>
        <span className="navbar-role-badge" title="Current user role (Demo)">
          {user.role}
        </span>

        <div className="navbar-dropdown-wrap">
          <button
            type="button"
            className="navbar-icon-btn"
            aria-label="Notifications"
            aria-expanded={showNotifications}
            onClick={() => {
              setShowNotifications((prev) => !prev);
              setShowProfileMenu(false);
            }}
          >
            <NavIcon name="bell" size={19} />
            {unreadCount > 0 && (
              <span className="navbar-notif-dot" aria-hidden="true" />
            )}
          </button>

          {showNotifications && (
            <div className="navbar-dropdown navbar-dropdown--wide" role="menu">
              <div className="navbar-dropdown-header">
                <span>Notifications</span>
                <span className="demo-pill">Demo</span>
              </div>
              <ul className="navbar-notif-list">
                {DEMO_NOTIFICATIONS.map((item) => (
                  <li key={item.id} className="navbar-notif-item">
                    <p className="navbar-notif-title">{item.title}</p>
                    <span className="navbar-notif-time">{item.time}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="navbar-dropdown-wrap">
          <button
            type="button"
            className="navbar-profile-btn"
            aria-label="User profile menu"
            aria-expanded={showProfileMenu}
            onClick={() => {
              setShowProfileMenu((prev) => !prev);
              setShowNotifications(false);
            }}
          >
            <span className="navbar-avatar" aria-hidden="true">
              {user.initials}
            </span>
            <span className="navbar-profile-meta">
              <span className="navbar-profile-name">{user.name}</span>
              <span className="navbar-profile-role">{user.role}</span>
            </span>
          </button>

          {showProfileMenu && (
            <div className="navbar-dropdown" role="menu">
              <div className="navbar-dropdown-user">
                <p className="navbar-dropdown-user-name">{user.name}</p>
                <p className="navbar-dropdown-user-email">{user.email}</p>
                <span className="demo-pill">Demo User • {user.role}</span>
              </div>
              <div className="navbar-dropdown-divider" />
              <button
                type="button"
                className="navbar-dropdown-item navbar-dropdown-item--danger"
                onClick={() => {
                  setShowProfileMenu(false);
                  onLogout?.();
                }}
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
