import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import offline from './src/worker/offlinePlugin.js';

export default defineConfig({
  plugins: [react(), offline()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:3000', '/files': 'http://localhost:3000' } },
  build: {
    chunkSizeWarningLimit: 600,
    // The colour library is one file that does everything; only the parts in use are kept.
    rollupOptions: { treeshake: { moduleSideEffects: (id) => !id.includes('material-color-utilities') } },
  },
  // Written for bundlers, which node does not find its way through.
  ssr: { noExternal: ['@material/material-color-utilities'] },
  test: {
    server: { deps: { inline: ['@material/material-color-utilities'] } },
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    globals: true,
    include: ['src/**/*.test.{js,jsx}'],
  },
});
