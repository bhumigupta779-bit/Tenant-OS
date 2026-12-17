import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import DashboardLayout from './components/DashboardLayout.jsx';
import ProtectedRoute, {
  IS_DEV_DASHBOARD_ACCESS_ENABLED,
} from './components/ProtectedRoute.jsx';
import DevTenantSwitcher from './components/DevTenantSwitcher.jsx';
import { useTenant } from './hooks/useTenant.js';
import { TENANT_STATES } from './context/TenantContext.jsx';
import { TenantError, TenantLoading } from './components/TenantStatus.jsx';

function App() {
  const { tenant, subdomain, status, error, isDevMock, refreshTenant } =
    useTenant();

  function renderAppContent() {
    switch (status) {
      case TENANT_STATES.LOADING:
        return <TenantLoading subdomain={subdomain} />;

      case TENANT_STATES.NOT_FOUND:
      case TENANT_STATES.INACTIVE:
      case TENANT_STATES.NO_TENANT:
      case TENANT_STATES.BACKEND_UNAVAILABLE:
        return (
          <TenantError
            status={status}
            error={error}
            subdomain={subdomain}
            onRetry={refreshTenant}
          />
        );

      case TENANT_STATES.READY:
        if (!tenant) {
          return (
            <TenantError
              status={TENANT_STATES.NO_TENANT}
              error={error}
              subdomain={subdomain}
              onRetry={refreshTenant}
            />
          );
        }

        return (
          <Routes>
            {/* Default root route goes to login; in dev, /dashboard is also directly accessible */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<Login />} />

            {/* DashboardLayout wraps the authenticated dashboard route */}
            <Route
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<Dashboard />} />
            </Route>
          </Routes>
        );

      default:
        return (
          <TenantError
            status={TENANT_STATES.BACKEND_UNAVAILABLE}
            error={error}
            subdomain={subdomain}
            onRetry={refreshTenant}
          />
        );
    }
  }

  return (
    <>
      {renderAppContent()}
      {import.meta.env.DEV &&
        (isDevMock || IS_DEV_DASHBOARD_ACCESS_ENABLED) && <DevTenantSwitcher />}
    </>
  );
}

export default App;
