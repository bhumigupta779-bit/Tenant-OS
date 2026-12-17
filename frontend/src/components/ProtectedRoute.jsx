import { Navigate, useLocation } from 'react-router-dom';

// Development-only bypass: never active in production builds because Vite
// evaluates `import.meta.env.DEV` to `false` during `npm run build`.
export const IS_DEV_DASHBOARD_ACCESS_ENABLED =
  import.meta.env.DEV && import.meta.env.VITE_ALLOW_DEV_DASHBOARD === 'true';

/**
 * Guards authenticated routes such as /dashboard.
 * - Production: always requires a verified auth session (redirects to /login otherwise).
 * - Development: permits direct access only when VITE_ALLOW_DEV_DASHBOARD=true.
 */
function ProtectedRoute({ children, isAuthenticated = false }) {
  const location = useLocation();

  if (IS_DEV_DASHBOARD_ACCESS_ENABLED) {
    return children;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export default ProtectedRoute;
