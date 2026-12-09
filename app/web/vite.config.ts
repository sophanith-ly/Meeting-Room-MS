import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      // pdf.js (confidential file viewer, issue #7) is large and only needed online: keep it out of the offline cache.
      workbox: { globIgnores: ['**/node_modules/**/*', '**/pdf-*.js', '**/pdf.worker*'] },
      manifest: {
        name: 'NIS — ការប្រជុំ និងការកក់បន្ទប់',
        short_name: 'NIS ប្រជុំ',
        lang: 'km',
        start_url: '/',
        display: 'standalone',
        background_color: '#FFFFFF',
        theme_color: '#1A1A96',
        icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
    }),
  ],
})
