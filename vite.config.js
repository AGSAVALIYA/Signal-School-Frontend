import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import offline from './src/worker/offlinePlugin.js';

const LIBRARIES = /node_modules\/(react|react-dom|scheduler|react-router|axios|i18next|react-i18next|@tanstack|@emotion|stylis|dayjs|@popperjs)\//;

export default defineConfig({
  plugins: [react(), offline()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:3000', '/files': 'http://localhost:3000', '/iclock': 'http://localhost:3000' } },
  build: {
    chunkSizeWarningLimit: 600,
    rolldownOptions: {
      // The colour library is one file that does everything; only the parts in use are kept.
      treeshake: { moduleSideEffects: (id) => !id.includes('material-color-utilities') },
      // Libraries every screen needs, in a file of their own: it stays the same when the app changes, and the offline worker
      // keeps files it has. So a phone loads 340 KB for an update instead of 500.
      output: { codeSplitting: { groups: [{ name: 'libraries', test: LIBRARIES }] } },
    },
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
