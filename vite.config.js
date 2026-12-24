import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.ico', 'sslogo.png'],
      manifest: {
        name: 'Signal School',
        short_name: 'Signal School',
        description: 'Attendance, students and syllabus for Signal School teachers',
        // The colours of the default look (src/theme/look.js), also in index.html.
        theme_color: '#eef0fc',
        background_color: '#eef0fc',
        display: 'standalone',
        id: '/',
        start_url: '/',
        icons: [
          { src: '/logo192.png', sizes: '192x192', type: 'image/png' },
          { src: '/logo512.png', sizes: '512x512', type: 'image/png' },
          // Android cuts icons to a circle or a rounded square: this one has the room for it.
          { src: '/logo-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        // Fonts are not precached (only the subsets a user's language needs get downloaded); they are cached on first use.
        globPatterns: ['**/*.{js,css,html,png,ico}'],
        globIgnores: ['**/logo512.png', '**/logo-maskable.png'],
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.destination === 'font',
            handler: 'CacheFirst',
            options: { cacheName: 'fonts', expiration: { maxEntries: 40, maxAgeSeconds: 365 * 86400 } },
          },
          {
            // Lets a teacher reopen today's attendance sheet without network.
            urlPattern: ({ url }) => /\/api\/v1\/(today|me|attendance\/today|attendance\/sections\/.+|sections|academic-years)$/.test(url.pathname),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-read',
              networkTimeoutSeconds: 8,
              expiration: { maxEntries: 200, maxAgeSeconds: 7 * 86400 },
              plugins: [
                {
                  // The same address answers differently per user, school and year: they are part of the cache key.
                  // (This function is copied into the service worker as text: it cannot use anything from this file.)
                  cacheKeyWillBeUsed: async ({ request }) => {
                    const h = (name) => request.headers.get(name) || '';
                    let user = '';
                    try {
                      user = JSON.parse(atob(h('Authorization').split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub;
                    } catch {
                      /* not logged in */
                    }
                    const url = new URL(request.url);
                    url.searchParams.set('_for', [user, h('X-School-Id'), h('X-Academic-Year')].join('.'));
                    return url.href;
                  },
                },
              ],
            },
          },
        ],
      },
    }),
  ],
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
