import { Link, useLocation } from 'react-router-dom';
import { useTenant } from '../hooks/useTenant.js';
import { IS_DEV_DASHBOARD_ACCESS_ENABLED } from './ProtectedRoute.jsx';

const DEV_OPTIONS = [
  { key: 'abc', label: 'ABC' },
  { key: 'xyz', label: 'XYZ' },
  { key: '__not_found__', label: 'Not Found' },
  { key: '__inactive__', label: 'Inactive' },
  { key: '__no_tenant__', label: 'No Tenant' },
  { key: '__backend_unavailable__', label: 'API Down' },
];

function DevTenantSwitcher() {
  const { isDevMock, devMockSelection, switchDevTenant } = useTenant();
  const location = useLocation();

  if (
    !import.meta.env.DEV ||
    (!isDevMock && !IS_DEV_DASHBOARD_ACCESS_ENABLED)
  ) {
    return null;
  }

  return (
    <aside className="dev-switcher" aria-label="Development tools bar">
      {IS_DEV_DASHBOARD_ACCESS_ENABLED && (
        <div className="dev-switcher-buttons">
          <span className="dev-switcher-label">Dev Routes</span>
          <Link
            to="/login"
            className={`dev-switcher-btn ${
              location.pathname === '/login' ? 'dev-switcher-btn--active' : ''
            }`}
            style={{ textDecoration: 'none' }}
          >
            Login
          </Link>
          <Link
            to="/dashboard"
            className={`dev-switcher-btn ${
              location.pathname === '/dashboard'
                ? 'dev-switcher-btn--active'
                : ''
            }`}
            style={{ textDecoration: 'none' }}
          >
            Dashboard
          </Link>
        </div>
      )}

      {isDevMock && (
        <div className="dev-switcher-buttons">
          <span className="dev-switcher-label">Tenant Mock</span>
          {DEV_OPTIONS.map((option) => {
            const isActive = devMockSelection === option.key;
            return (
              <button
                key={option.key}
                type="button"
                onClick={() => switchDevTenant(option.key)}
                className={`dev-switcher-btn ${
                  isActive ? 'dev-switcher-btn--active' : ''
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      )}
    </aside>
  );
}

export default DevTenantSwitcher;
