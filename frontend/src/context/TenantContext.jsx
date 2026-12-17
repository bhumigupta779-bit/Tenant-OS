import { createContext, useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import {
  fetchTenantConfig,
  TENANT_ERROR_CODES,
} from '../services/tenantService.js';

export const TenantContext = createContext(null);

export const TENANT_STATES = {
  LOADING: 'loading',
  READY: 'ready',
  NOT_FOUND: 'not_found',
  INACTIVE: 'inactive',
  NO_TENANT: 'no_tenant',
  BACKEND_UNAVAILABLE: 'backend_unavailable',
};

const HEX_COLOR_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const IPV4_REGEX = /^\d{1,3}(\.\d{1,3}){3}$/;

export const IS_DEV_MOCK_ENABLED =
  import.meta.env.DEV && import.meta.env.VITE_ENABLE_DEV_MOCK === 'true';

/**
 * Reads the hostname label for display hints and dev-mock selection only.
 * The backend independently performs authoritative tenant identification.
 */
function getHostnameSubdomainHint(hostname) {
  if (!hostname) {
    return null;
  }

  const cleanHost = hostname.split(':')[0].toLowerCase().trim();
  if (!cleanHost || cleanHost === 'localhost' || IPV4_REGEX.test(cleanHost)) {
    return null;
  }

  const parts = cleanHost.split('.').filter(Boolean);

  if (parts.length >= 2 && parts[parts.length - 1] === 'localhost') {
    return parts[0] === 'www' ? null : parts[0];
  }

  if (parts.length >= 3) {
    return parts[0] === 'www' ? null : parts[0];
  }

  return null;
}

function normalizeHex(color) {
  if (typeof color !== 'string') {
    return null;
  }

  const trimmed = color.trim();
  if (!HEX_COLOR_REGEX.test(trimmed)) {
    return null;
  }

  if (trimmed.length === 4) {
    return (
      '#' +
      trimmed[1] +
      trimmed[1] +
      trimmed[2] +
      trimmed[2] +
      trimmed[3] +
      trimmed[3]
    ).toLowerCase();
  }

  return trimmed.toLowerCase();
}

function hexToRgb(hex) {
  const value = parseInt(hex.slice(1), 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

function darkenHex(hex, factor = 0.85) {
  const { r, g, b } = hexToRgb(hex);
  const toHex = (channel) =>
    Math.max(0, Math.min(255, Math.round(channel * factor)))
      .toString(16)
      .padStart(2, '0');

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function applyTenantTheme(primaryColor) {
  const root = document.documentElement;
  const safeHex = normalizeHex(primaryColor);

  if (!safeHex) {
    root.style.removeProperty('--color-primary');
    root.style.removeProperty('--color-primary-hover');
    root.style.removeProperty('--color-primary-soft');
    root.style.removeProperty('--color-primary-ring');
    return;
  }

  const { r, g, b } = hexToRgb(safeHex);
  root.style.setProperty('--color-primary', safeHex);
  root.style.setProperty('--color-primary-hover', darkenHex(safeHex, 0.85));
  root.style.setProperty('--color-primary-soft', `rgba(${r}, ${g}, ${b}, 0.1)`);
  root.style.setProperty('--color-primary-ring', `rgba(${r}, ${g}, ${b}, 0.2)`);
}

function mapErrorToState(err) {
  switch (err?.code) {
    case TENANT_ERROR_CODES.NOT_FOUND:
      return {
        status: TENANT_STATES.NOT_FOUND,
        error: {
          code: TENANT_ERROR_CODES.NOT_FOUND,
          title: 'Tenant Not Found',
          message:
            err.message ||
            'We could not find an organization workspace for this domain.',
        },
      };

    case TENANT_ERROR_CODES.INACTIVE:
      return {
        status: TENANT_STATES.INACTIVE,
        error: {
          code: TENANT_ERROR_CODES.INACTIVE,
          title: 'Tenant Workspace Inactive',
          message:
            err.message ||
            'This workspace has been deactivated. Please contact your administrator.',
        },
      };

    case TENANT_ERROR_CODES.NO_TENANT:
      return {
        status: TENANT_STATES.NO_TENANT,
        error: {
          code: TENANT_ERROR_CODES.NO_TENANT,
          title: 'No Tenant Information',
          message:
            err.message ||
            'No organization workspace was identified for this URL.',
        },
      };

    case TENANT_ERROR_CODES.BACKEND_UNAVAILABLE:
    default:
      return {
        status: TENANT_STATES.BACKEND_UNAVAILABLE,
        error: {
          code: TENANT_ERROR_CODES.BACKEND_UNAVAILABLE,
          title: 'Backend Unavailable',
          message:
            err?.message ||
            'Unable to reach the TenantOS server right now. Please try again.',
        },
      };
  }
}

export function TenantProvider({ children }) {
  const [tenant, setTenant] = useState(null);
  const [subdomain, setSubdomain] = useState(() =>
    getHostnameSubdomainHint(window.location.hostname)
  );
  const [status, setStatus] = useState(TENANT_STATES.LOADING);
  const [error, setError] = useState(null);
  const [devMockSelection, setDevMockSelectionState] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);

  const refreshTenant = useCallback(() => {
    setReloadCount((count) => count + 1);
  }, []);

  const switchDevTenant = useCallback(async (selectionKey) => {
    if (!IS_DEV_MOCK_ENABLED) {
      return;
    }

    const { setDevMockSelection } = await import('../config/devTenantMock.js');
    setDevMockSelection(selectionKey);
    setReloadCount((count) => count + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let isMounted = true;

    async function loadTenant() {
      const hostHint = getHostnameSubdomainHint(window.location.hostname);
      setStatus(TENANT_STATES.LOADING);
      setError(null);

      try {
        let config;

        // Development-only mock path (stripped out of production builds by Vite)
        if (IS_DEV_MOCK_ENABLED) {
          const { getDevMockSelection, fetchDevMockTenantConfig } =
            await import('../config/devTenantMock.js');
          const selected = getDevMockSelection(hostHint);

          if (!isMounted) {
            return;
          }

          setDevMockSelectionState(selected);
          setSubdomain(
            selected && !selected.startsWith('__') ? selected : hostHint
          );
          config = await fetchDevMockTenantConfig(selected);
        } else {
          setDevMockSelectionState(null);
          setSubdomain(hostHint);
          config = await fetchTenantConfig(controller.signal);
        }

        if (!isMounted) {
          return;
        }

        setTenant(config);
        setSubdomain(config.subdomain || hostHint);
        setStatus(TENANT_STATES.READY);
        applyTenantTheme(config.primaryColor);
        document.title = `${config.name} | TenantOS`;
      } catch (err) {
        if (!isMounted || axios.isCancel(err) || err?.code === 'ERR_CANCELED') {
          return;
        }

        const mapped = mapErrorToState(err);
        applyTenantTheme(null);
        document.title = 'TenantOS';
        setTenant(null);
        setStatus(mapped.status);
        setError(mapped.error);
      }
    }

    loadTenant();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [reloadCount]);

  return (
    <TenantContext.Provider
      value={{
        tenant,
        subdomain,
        status,
        loading: status === TENANT_STATES.LOADING,
        error,
        isDevMock: IS_DEV_MOCK_ENABLED,
        devMockSelection,
        switchDevTenant,
        refreshTenant,
      }}
    >
      {children}
    </TenantContext.Provider>
  );
}
