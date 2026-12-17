import axios from 'axios';
import api from './api.js';

export const TENANT_ERROR_CODES = {
  NOT_FOUND: 'NOT_FOUND',
  INACTIVE: 'INACTIVE',
  NO_TENANT: 'NO_TENANT',
  BACKEND_UNAVAILABLE: 'BACKEND_UNAVAILABLE',
};

function createTenantError(code, message, status) {
  const error = new Error(message);
  error.code = code;
  if (status) {
    error.status = status;
  }
  return error;
}

/**
 * Classifies Axios / API errors into explicit frontend tenant error codes.
 */
export function classifyTenantServiceError(err) {
  if (err?.code && Object.values(TENANT_ERROR_CODES).includes(err.code)) {
    return err;
  }

  const status = err?.response?.status ?? err?.status;
  const serverCode = err?.response?.data?.code;
  const serverMessage = err?.response?.data?.message;

  if (!err?.response) {
    return createTenantError(
      TENANT_ERROR_CODES.BACKEND_UNAVAILABLE,
      'Unable to connect to the TenantOS backend server. Please verify the API is running and try again.'
    );
  }

  if (status === 404 || serverCode === 'TENANT_NOT_FOUND') {
    return createTenantError(
      TENANT_ERROR_CODES.NOT_FOUND,
      serverMessage ||
        'We could not find an organization workspace matching this URL.',
      404
    );
  }

  if (
    status === 403 ||
    status === 423 ||
    serverCode === 'TENANT_INACTIVE'
  ) {
    return createTenantError(
      TENANT_ERROR_CODES.INACTIVE,
      serverMessage ||
        'This tenant workspace is currently inactive. Please contact your administrator.',
      status
    );
  }

  if (status === 400 || serverCode === 'NO_TENANT') {
    return createTenantError(
      TENANT_ERROR_CODES.NO_TENANT,
      serverMessage ||
        'No tenant information was found for this request. Access TenantOS through your company subdomain.',
      400
    );
  }

  return createTenantError(
    TENANT_ERROR_CODES.BACKEND_UNAVAILABLE,
    serverMessage ||
      'The TenantOS service is temporarily unavailable. Please try again shortly.',
    status
  );
}

/**
 * Fetches branding and configuration for the current tenant from the backend API.
 *
 * Security note: No tenant ID is sent by the frontend. The backend must
 * independently identify and validate the tenant from the incoming Host header.
 */
export async function fetchTenantConfig(signal) {
  try {
    const response = await api.get('/api/tenant/config', { signal });
    const payload = response.data;

    // Guard against HTML SPA fallback responses when no backend/proxy is mounted
    if (typeof payload === 'string') {
      throw createTenantError(
        TENANT_ERROR_CODES.BACKEND_UNAVAILABLE,
        'Backend API (/api/tenant/config) is unavailable or not configured.',
        503
      );
    }

    const raw = payload?.tenant || payload?.data || payload;

    if (!raw || typeof raw !== 'object' || !raw.name) {
      throw createTenantError(
        TENANT_ERROR_CODES.NO_TENANT,
        'No valid tenant information was returned by the server.',
        400
      );
    }

    if (
      raw.isActive === false ||
      raw.active === false ||
      raw.status === 'inactive'
    ) {
      throw createTenantError(
        TENANT_ERROR_CODES.INACTIVE,
        'This tenant workspace is currently inactive. Please contact your administrator.',
        403
      );
    }

    return {
      name: raw.name,
      subdomain: raw.subdomain || '',
      primaryColor: raw.primaryColor || '#2563eb',
      logoUrl: raw.logoUrl || '',
      isActive: true,
    };
  } catch (err) {
    if (axios.isCancel(err) || err?.code === 'ERR_CANCELED') {
      throw err;
    }
    throw classifyTenantServiceError(err);
  }
}
