import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Vite configuration for the TenantOS React frontend
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxyTarget = env.VITE_API_PROXY_TARGET || '';

  return {
    plugins: [react()],
    server: {
      host: '::',
      port: 5173,
      open: false,
      allowedHosts: ['localhost', '.localhost'],
      proxy: proxyTarget
        ? {
            '/api': {
              target: proxyTarget,
              changeOrigin: false,
            },
          }
        : undefined,
    },
  };
});
