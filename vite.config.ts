import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './', // bisa diunggah ke alamat utama maupun subfolder
  define: { __DIBANGUN__: JSON.stringify(new Date().toISOString()) },
  build: { target: 'es2022' },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['ikon.svg', 'apple-touch-icon.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], cleanupOutdatedCaches: true },
      manifest: {
        id: './', name: 'Takar Ransum Unggas', short_name: 'Takar Ransum', lang: 'id', dir: 'ltr',
        description: 'Penghitung campuran pakan untuk ayam petelur, ayam kampung, itik petelur, dan bebek pedaging.',
        start_url: './', scope: './', display: 'standalone', orientation: 'portrait',
        theme_color: '#ffffff', background_color: '#ffffff', categories: ['utilities', 'productivity'],
        icons: [
          { src: 'ikon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'ikon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'ikon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { include: ['tests/unit/**/*.test.ts'] },
})
