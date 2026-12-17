import axios from 'axios';

// Shared Axios client with a configurable base URL from environment variables.
// Leaving VITE_API_BASE_URL empty uses relative paths (/api/...), preserving the
// current subdomain Host header when served same-origin or through Vite's proxy.
const api = axios.create({
  baseURL: import.meta.env?.VITE_API_BASE_URL || '',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;
