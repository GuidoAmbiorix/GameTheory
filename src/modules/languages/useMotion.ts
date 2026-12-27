import { ref, watch } from 'vue'

const KEY = 'gt-manhwa-animacion'
// Al principio sigue el ajuste del sistema; lo que elijas en el lector manda y se recuerda en este dispositivo.
const motion = ref(!(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches))
try {
  const saved = localStorage.getItem(KEY)
  if (saved) motion.value = saved === 'si'
} catch {
  /* sin almacenamiento */
}
watch(motion, (v) => {
  try {
    localStorage.setItem(KEY, v ? 'si' : 'no')
  } catch {
    /* sin almacenamiento */
  }
})
export const useMotion = () => motion
