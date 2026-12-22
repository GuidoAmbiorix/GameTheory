import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

/**
 * Lectura en grande: el libro ocupa toda la ventana y, si el navegador lo permite, la pantalla entera.
 * En iPhone no existe la pantalla completa para páginas: ahí solo cubre la ventana.
 */
export function useBigReader() {
  const big = ref(false)

  async function toggle() {
    big.value = !big.value
    try {
      if (big.value) await document.documentElement.requestFullscreen?.()
      else if (document.fullscreenElement) await document.exitFullscreen()
    } catch {
      /* sin permiso para pantalla completa: basta con cubrir la ventana */
    }
  }

  // Esc cierra: con pantalla completa el navegador solo avisa del cambio, no de la tecla.
  function onFullscreen() {
    if (!document.fullscreenElement) big.value = false
  }
  function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape' && big.value) toggle()
  }

  watch(big, (on) => {
    document.documentElement.style.overflow = on ? 'hidden' : ''
    // El libro cambia de sitio en la página y pierde el foco: se devuelve al botón.
    nextTick(() => document.querySelector<HTMLElement>('[data-big]')?.focus({ preventScroll: true }))
  }, { flush: 'post' })

  onMounted(() => {
    document.addEventListener('fullscreenchange', onFullscreen)
    window.addEventListener('keydown', onKey)
  })
  onBeforeUnmount(() => {
    document.removeEventListener('fullscreenchange', onFullscreen)
    window.removeEventListener('keydown', onKey)
    document.documentElement.style.overflow = ''
    if (big.value && document.fullscreenElement) document.exitFullscreen().catch(() => {})
  })

  return { big, toggle }
}
