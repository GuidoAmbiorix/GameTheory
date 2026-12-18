import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // 5175: ADRCONFIG usa 5173 y ADRAU 5174.
  server: { port: 5175 },
  // El contenido de los libros va en su propio archivo para no mezclarlo con el código de la app.
  build: {
    chunkSizeWarningLimit: 4000,
    rollupOptions: { output: { manualChunks: (id) => (id.includes('/src/content/') ? 'content' : undefined) } },
  },
})
