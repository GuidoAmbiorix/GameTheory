import './assets/main.css'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import Lara from '@primevue/themes/lara'
import App from './App.vue'
import router from './router'

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.use(PrimeVue, { theme: { preset: Lara, options: { darkModeSelector: '.dark' } } })
// Espera la ruta inicial: así el panel no muestra antes la pantalla de entrada.
router.isReady().then(() => app.mount('#app'))
