import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // The user guide page reads docs/guide (issue #55), outside this folder.
  server: { fs: { allow: ['..', '../../docs/guide'] } },
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      // pdf.js (confidential file viewer, issue #7) is large and only needed online: keep it out of the offline cache.
      workbox: {
        importScripts: ['/push-sw.js'],
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,webmanifest}'],
        // The user guide's pictures and slides (issue #55) are read online only.
        globIgnores: ['**/node_modules/**/*', '**/pdf-*.js', '**/pdf.worker*', '**/*.xlsx', '**/assets/[0-9][0-9]-*.jpg', '**/*.pptx'],
        // Offline (issue #15): the Khmer fonts too, once they have been loaded online.
        runtimeCaching: [
          { urlPattern: /^https:\/\/fonts\.googleapis\.com\//, handler: 'StaleWhileRevalidate', options: { cacheName: 'google-fonts-css' } },
          { urlPattern: /^https:\/\/fonts\.gstatic\.com\//, handler: 'CacheFirst', options: { cacheName: 'google-fonts', expiration: { maxEntries: 30, maxAgeSeconds: 365 * 86400 }, cacheableResponse: { statuses: [0, 200] } } },
        ],
      },
      manifest: {
        name: 'NIS — ការប្រជុំ និងការកក់បន្ទប់',
        short_name: 'NIS ប្រជុំ',
        lang: 'km',
        start_url: '/',
        display: 'standalone',
        background_color: '#FFFFFF',
        theme_color: '#1A1A96',
        icons: [
          { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
