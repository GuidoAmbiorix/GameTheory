import './assets/main.css'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import Lara from '@primevue/themes/lara'
import App from './App.vue'
import router from './router'

// Tras publicar, una app abierta puede pedir archivos de la versión anterior, que ya no existen: se recarga para traer la nueva.
// Como mucho una vez por minuto, para no quedarse recargando si lo que falla es la red.
window.addEventListener('vite:preloadError', () => {
  const last = Number(sessionStorage.getItem('gt-recarga'))
  if (Date.now() - last < 60_000) return
  sessionStorage.setItem('gt-recarga', String(Date.now()))
  location.reload()
})

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.use(PrimeVue, { theme: { preset: Lara, options: { darkModeSelector: '.dark' } } })
// Espera la ruta inicial: así el panel no muestra antes la pantalla de entrada.
router.isReady().then(() => app.mount('#app'))
