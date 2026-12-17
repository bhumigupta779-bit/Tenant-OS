// Development-only mock tenant configuration.
// Loaded ONLY via dynamic import inside `if (import.meta.env.DEV && ...)`
// so Vite completely excludes this file from production builds.

export const DEV_MOCK_STORAGE_KEY = 'tenantos_dev_mock_tenant';

function createSvgLogoDataUri(initials, color) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${color}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="700">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const DEV_TENANT_MOCKS = {
  abc: {
    name: 'ABC Technologies',
    subdomain: 'abc',
    primaryColor: '#2563eb',
    logoUrl: createSvgLogoDataUri('ABC', '#2563eb'),
    isActive: true,
  },
  xyz: {
    name: 'XYZ Solutions',
    subdomain: 'xyz',
    primaryColor: '#7c3aed',
    logoUrl: createSvgLogoDataUri('XYZ', '#7c3aed'),
    isActive: true,
  },
};

export function getDevMockSelection(hostnameSubdomain) {
  const stored = sessionStorage.getItem(DEV_MOCK_STORAGE_KEY);
  if (stored) {
    return stored;
  }

  if (hostnameSubdomain) {
    return hostnameSubdomain;
  }

  const envDefault = (import.meta.env?.VITE_DEV_TENANT || '').trim().toLowerCase();
  return envDefault || null;
}

export function setDevMockSelection(key) {
  if (!key) {
    sessionStorage.removeItem(DEV_MOCK_STORAGE_KEY);
    return;
  }
  sessionStorage.setItem(DEV_MOCK_STORAGE_KEY, key);
}

export async function fetchDevMockTenantConfig(selectionKey) {
  // Brief simulated delay so the Loading state can be observed in dev mode
  await new Promise((resolve) => setTimeout(resolve, 180));

  if (!selectionKey || selectionKey === '__no_tenant__') {
    const error = new Error(
      'No tenant workspace was provided. Select a dev tenant or open a company subdomain.'
    );
    error.code = 'NO_TENANT';
    throw error;
  }

  if (selectionKey === '__backend_unavailable__') {
    const error = new Error(
      'Simulated backend outage: unable to connect to the TenantOS server.'
    );
    error.code = 'BACKEND_UNAVAILABLE';
    throw error;
  }

  if (selectionKey === '__inactive__') {
    const error = new Error(
      'This workspace is currently inactive. Please contact your organization administrator.'
    );
    error.code = 'INACTIVE';
    throw error;
  }

  const tenant = DEV_TENANT_MOCKS[selectionKey];
  if (!tenant || selectionKey === '__not_found__') {
    const error = new Error(
      `No tenant workspace was found for "${selectionKey === '__not_found__' ? 'unknown' : selectionKey}".`
    );
    error.code = 'NOT_FOUND';
    throw error;
  }

  return { ...tenant };
}
