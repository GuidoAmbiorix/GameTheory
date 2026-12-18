import { defineStore } from 'pinia'
import { ref } from 'vue'

// SHA-256 del código de acceso. El repo es público, así que nunca se guarda el código en texto plano.
const CODE_HASH = 'd5153a8e6fa6caad01f67479b366b5d9f3b6350e594dd3f8776d4edb7a2a889c'
const KEY = 'gt-unlocked'

export async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function readUnlocked(): boolean {
  try {
    return sessionStorage.getItem(KEY) === CODE_HASH
  } catch {
    return false
  }
}

export const useLockStore = defineStore('lock', () => {
  const unlocked = ref(readUnlocked())

  async function tryUnlock(code: string): Promise<boolean> {
    if ((await sha256(code)) !== CODE_HASH) return false
    unlocked.value = true
    try {
      sessionStorage.setItem(KEY, CODE_HASH)
    } catch {
      /* sin almacenamiento: queda desbloqueado solo en memoria */
    }
    return true
  }

  function lock() {
    unlocked.value = false
    try {
      sessionStorage.removeItem(KEY)
    } catch {
      /* nada */
    }
  }

  return { unlocked, tryUnlock, lock }
})
