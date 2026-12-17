import Button from './Button.jsx';
import Logo from './Logo.jsx';
import { TENANT_STATES } from '../context/TenantContext.jsx';

const ERROR_STATE_META = {
  [TENANT_STATES.NOT_FOUND]: {
    badge: '404 • Tenant Not Found',
    tone: 'danger',
    hint: 'Double-check the company subdomain in your browser address bar.',
  },
  [TENANT_STATES.INACTIVE]: {
    badge: '403 • Tenant Inactive',
    tone: 'warning',
    hint: 'Your organization administrator can reactivate this workspace.',
  },
  [TENANT_STATES.NO_TENANT]: {
    badge: 'No Tenant Information',
    tone: 'neutral',
    hint: 'Open TenantOS from a workspace URL (e.g. abc.localhost:5173 or your company subdomain).',
  },
  [TENANT_STATES.BACKEND_UNAVAILABLE]: {
    badge: 'Service Unavailable',
    tone: 'danger',
    hint: 'Check that the backend API server is running and reachable.',
  },
};

export function TenantLoading({ subdomain }) {
  return (
    <main className="tenant-status-page" aria-busy="true">
      <section className="tenant-status-card">
        <div className="tenant-spinner" aria-hidden="true" />
        <h1 className="tenant-status-title">Loading workspace</h1>
        <p className="tenant-status-message">
          {subdomain
            ? `Fetching configuration for "${subdomain}"...`
            : 'Connecting to TenantOS workspace configuration...'}
        </p>
      </section>
    </main>
  );
}

export function TenantError({ status, error, subdomain, onRetry }) {
  const meta =
    ERROR_STATE_META[status] || ERROR_STATE_META[TENANT_STATES.BACKEND_UNAVAILABLE];
  const title = error?.title || 'Workspace Unavailable';
  const message =
    error?.message ||
    'We could not load this workspace. Please verify the URL or try again.';

  return (
    <main className="tenant-status-page">
      <section className="tenant-status-card" role="alert">
        <div className="tenant-status-brand">
          <Logo name="TenantOS" logoUrl="" />
        </div>

        <div className={`tenant-error-badge tenant-error-badge--${meta.tone}`}>
          {meta.badge}
          {subdomain ? ` • ${subdomain}` : ''}
        </div>

        <h1 className="tenant-status-title">{title}</h1>
        <p className="tenant-status-message">{message}</p>
        <p className="tenant-status-hint">{meta.hint}</p>

        {onRetry && (
          <div className="tenant-status-actions">
            <Button type="button" variant="primary" onClick={onRetry}>
              Try Again
            </Button>
          </div>
        )}
      </section>
    </main>
  );
}
