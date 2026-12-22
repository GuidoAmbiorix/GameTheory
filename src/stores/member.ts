import { defineStore } from 'pinia'
import { ref } from 'vue'
import { db } from '@/db/database'
import { importDoc } from '@/modules/sync/doc'
import { emptyDoc } from '@/modules/sync/merge'
import type { Me, TableSeat, TableView } from '@/modules/members/types'

// Quién eres en este dispositivo. No es una llave: solo permite leer sin conexión; el servidor decide con la sesión.
const KEY = 'gt-silla'
const OWNER = 'gt-dueno'

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* sin almacenamiento: dura lo que dure la pestaña */
  }
}
function remembered(): Me | null {
  try {
    const m = JSON.parse(read(KEY) ?? 'null') as Me | null
    return m && typeof m.id === 'string' && typeof m.seat === 'number' ? m : null
  } catch {
    return null
  }
}

export const useMemberStore = defineStore('member', () => {
  const me = ref<Me | null>(remembered())
  const seats = ref<TableSeat[]>([])

  async function seat(view: TableView) {
    // Otra persona en el mismo dispositivo: empieza con su propio progreso, no con el anterior.
    const owner = read(OWNER)
    if (owner && owner !== view.me.id) await importDoc(db, emptyDoc())
    write(OWNER, view.me.id)
    write(KEY, JSON.stringify(view.me))
    seats.value = view.seats
    me.value = view.me
  }

  function forget() {
    write(KEY, null)
    me.value = null
    seats.value = []
  }

  /** Devuelve el mensaje de error, o null si entró. */
  async function enter(key: string): Promise<string | null> {
    try {
      const res = await fetch('/api/mesa', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key }) })
      const data = (await res.json().catch(() => null)) as (TableView & { error?: string }) | null
      if (!res.ok || !data) return data?.error ?? 'El servidor no respondió.'
      await seat(data)
      return null
    } catch {
      return 'No hay conexión con el servidor.'
    }
  }

  /** Confirma la silla con el servidor. Sin red, sigue valiendo lo recordado. */
  async function check() {
    if (!me.value) return
    try {
      const res = await fetch('/api/mesa')
      if (res.status === 401) forget()
      else if (res.ok) await seat((await res.json()) as TableView)
    } catch {
      /* sin conexión */
    }
  }

  async function leave() {
    await fetch('/api/mesa', { method: 'DELETE' }).catch(() => null)
    forget()
  }

  return { me, seats, enter, check, leave }
})
