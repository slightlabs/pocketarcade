/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages serves project sites from /<repo>/. CI sets BASE_PATH accordingly;
// local development and custom domains use "/".
const base = process.env.BASE_PATH ?? '/';

// Absolute site URL for link previews in index.html (%VITE_SITE_URL%).
// CI sets it per repository (from CNAME if present); this default is the official deployment.
process.env.VITE_SITE_URL ??= 'https://pocketarcade.link/';

export default defineConfig({
  base,
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? '0.0.0'),
  },
  plugins: [
    react(),
    VitePWA({
      // Ask the user before activating a new version (see src/pwa/useServiceWorker.ts).
      registerType: 'prompt',
      // The manifest lives in public/manifest.webmanifest and is linked from index.html.
      manifest: false,
      workbox: {
        // Precache the app shell and every game chunk so all games work offline.
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        // The link-preview image is for crawlers, not needed offline.
        globIgnores: ['og-image.png'],
        navigateFallback: 'index.html',
        // The static pages (scripts/build-pages.mjs) are real files, not app routes.
        navigateFallbackDenylist: [/\/(games|collections)\//, /\/(sitemap\.xml|robots\.txt)$/],
        cleanupOutdatedCaches: true,
        // Control the page that installed the worker, so lazy game chunks are
        // served from the cache even during the very first visit.
        clientsClaim: true,
      },
      devOptions: { enabled: false },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
