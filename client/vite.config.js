import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Forwards /api calls to the local Cloudflare Worker during development
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyRequest) => {
            proxyRequest.setHeader('Origin', 'http://127.0.0.1:8787');
          });
        },
      },
      '/videos': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
      },
    },
  },
});
