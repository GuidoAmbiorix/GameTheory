import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'
import { mesaLocal } from './tools/mesa_local'

export default defineConfig({
  // En GitHub Pages la app vive en /GameTheory/; el workflow lo pasa por BASE_PATH. En local es la raíz.
  base: process.env.BASE_PATH ?? '/',
  plugins: [
    vue(),
    mesaLocal(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'The Society',
        short_name: 'The Society',
        description: 'Libros, juegos y acciones para decidir, influir y liderar mejor.',
        lang: 'es',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0b0807',
        theme_color: '#0b0807',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // El contenido de los libros pesa ~5 MB: se guarda completo para leer sin conexión.
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        runtimeCaching: [
          // Motor de ajedrez: se guarda la primera vez que se usa.
          { urlPattern: /\/stockfish\/.*\.wasm$/, handler: 'CacheFirst', options: { cacheName: 'stockfish', cacheableResponse: { statuses: [200] } } },
          // Frases grabadas de «Hablar»: cada una se guarda al oírla.
          { urlPattern: /\/voz\/.*\.m4a$/, handler: 'CacheFirst', options: { cacheName: 'voz', cacheableResponse: { statuses: [200] }, rangeRequests: true } },
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: { cacheName: 'google-fonts', expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 }, cacheableResponse: { statuses: [0, 200] } },
          },
        ],
      },
    }),
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // 5180: ADRCONFIG usa 5173, ADRAU 5174 y ADR POA 5175. host: true permite abrirla desde el celular en la misma red.
  server: { port: 5180, strictPort: true, host: true },
  // El contenido de los libros va en su propio archivo para no mezclarlo con el código de la app.
  build: {
    chunkSizeWarningLimit: 6000,
    rollupOptions: { output: { manualChunks: (id) => (id.includes('/src/content/') && !/\/(idiomas|hablar)\//.test(id) ? 'content' : undefined) } },
  },
})
