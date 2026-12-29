import preact from '@preact/preset-vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Относительные пути: приложение работает по любому адресу, в том числе во вложенной папке.
  base: './',
  plugins: [
    preact(),
    VitePWA({
      // Новая версия ждёт, пока её позовёт ui/update.ts: она не вмешивается посреди примера.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icons/*.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,webp,png,svg}'], cleanupOutdatedCaches: true },
      manifest: {
        name: 'Math is simple',
        short_name: 'Math',
        lang: 'ru',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0A0406',
        theme_color: '#0A0406',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
