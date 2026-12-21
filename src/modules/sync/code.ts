// Código de partida: identifica tu progreso en el servidor. Sin letras que se confunden (0/O, 1/I/L).
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const KEY = 'gt-partida'

export function newCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12))
  const chars = [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('')
  return `GT-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`
}

export function normalizeCode(input: string): string {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^GT/, '')
  return raw.length === 12 ? `GT-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}` : input.trim().toUpperCase()
}

export const isValidCode = (c: string) => /^GT-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(c)

export function loadCode(): string | null {
  try {
    const c = localStorage.getItem(KEY)
    return c && isValidCode(c) ? c : null
  } catch {
    return null
  }
}

export function storeCode(c: string | null) {
  try {
    if (c) localStorage.setItem(KEY, c)
    else localStorage.removeItem(KEY)
  } catch {
    /* sin almacenamiento: la partida dura lo que dure la pestaña */
  }
}
