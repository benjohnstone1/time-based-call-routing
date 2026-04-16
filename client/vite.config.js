import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // In dev, proxy function calls to twilio serverless dev server
      '/config': 'http://localhost:3000',
      '/config-hours': 'http://localhost:3000',
      '/config-forwarding': 'http://localhost:3000',
      '/calls': 'http://localhost:3000',
      '/calls-test': 'http://localhost:3000',
      '/calls-clear': 'http://localhost:3000',
      '/sync-token': 'http://localhost:3000',
      '/voice': 'http://localhost:3000',
    },
  },
  build: {
    outDir: '../assets',
    emptyOutDir: true,
    rollupOptions: {
      output: {
        entryFileNames: 'bundle.js',
        chunkFileNames: 'bundle-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
});
