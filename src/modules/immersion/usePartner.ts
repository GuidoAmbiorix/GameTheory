import { ref } from 'vue'
import type { Partner } from './scene'

// Con quién se imagina: se recuerda solo en este dispositivo.
const KEY = 'gt-con-quien'
function read(): Partner {
  try {
    return localStorage.getItem(KEY) === 'ella' ? 'ella' : 'él'
  } catch {
    return 'él'
  }
}
const partner = ref<Partner>(read())

export function usePartner() {
  function setPartner(p: Partner) {
    partner.value = p
    try {
      localStorage.setItem(KEY, p)
    } catch {
      /* sin almacenamiento */
    }
  }
  return { partner, setPartner }
}
