import { NavLink } from 'react-router-dom';
import Logo from './Logo.jsx';
import NavIcon from './NavIcon.jsx';
import { SIDEBAR_NAV_ITEMS } from '../config/navigation.js';

function Sidebar({
  navItems = SIDEBAR_NAV_ITEMS,
  isOpen = false,
  onClose,
  onLogout,
}) {
  return (
    <aside
      className={`sidebar ${isOpen ? 'sidebar--open' : ''}`}
      aria-label="Primary sidebar navigation"
    >
      <div className="sidebar-header">
        <Logo />
        <button
          type="button"
          className="sidebar-close-btn"
          onClick={onClose}
          aria-label="Close navigation menu"
        >
          <NavIcon name="close" size={18} />
        </button>
      </div>

      <nav className="sidebar-nav">
        <p className="sidebar-section-label">Workspace</p>
        <ul className="sidebar-nav-list">
          {navItems.map((item) => (
            <li key={item.id}>
              {item.implemented ? (
                <NavLink
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `sidebar-nav-link ${
                      isActive ? 'sidebar-nav-link--active' : ''
                    }`
                  }
                >
                  <NavIcon name={item.icon} size={18} />
                  <span>{item.label}</span>
                </NavLink>
              ) : (
                <span
                  className="sidebar-nav-link sidebar-nav-link--disabled"
                  aria-disabled="true"
                  title={`${item.label} page is not built yet`}
                >
                  <NavIcon name={item.icon} size={18} />
                  <span>{item.label}</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      </nav>

      <div className="sidebar-footer">
        <button
          type="button"
          className="sidebar-logout-btn"
          onClick={onLogout}
        >
          <NavIcon name="logout" size={18} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
