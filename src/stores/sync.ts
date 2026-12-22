import { defineStore } from 'pinia'
import { ref } from 'vue'
import { liveQuery, type Subscription } from 'dexie'
import { db } from '@/db/database'
import { exportDoc, importDoc } from '@/modules/sync/doc'
import { fingerprint, isSaveDoc, merge, type SaveDoc } from '@/modules/sync/merge'
import { isValidCode, loadCode, normalizeCode, storeCode } from '@/modules/sync/code'

export type SyncStatus = 'off' | 'idle' | 'syncing' | 'offline' | 'error'

const DEBOUNCE_MS = 4000
const POLL_MS = 120_000

/**
 * Sincroniza la partida local (Dexie) con el servidor. La base local siempre manda en el día a día:
 * la app funciona sin red y los cambios se suben unos segundos después, o al volver la conexión.
 * El servidor sabe de quién es la partida por la sesión del miembro; aquí no se maneja ninguna clave.
 */
export const useSyncStore = defineStore('sync', () => {
  const status = ref<SyncStatus>('off')
  const lastSync = ref<string | null>(null)
  const error = ref('')

  let lastPrint = ''
  let timer: ReturnType<typeof setTimeout> | undefined
  let running = false
  let again = false
  let started = false
  let sub: Subscription | undefined

  async function syncNow() {
    if (!started) return
    if (running) {
      again = true
      return
    }
    if (!navigator.onLine) {
      status.value = 'offline'
      return
    }
    running = true
    status.value = 'syncing'
    try {
      const local = await exportDoc(db)
      const res = await fetch('/api/partida', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(local),
      })
      if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? `El servidor respondió ${res.status}.`)
      const remote: unknown = await res.json()
      if (!isSaveDoc(remote)) throw new Error('El servidor devolvió una partida inválida.')
      if (fingerprint(remote) !== fingerprint(local)) await importDoc(db, remote)
      // La huella se toma de la base ya importada: así el aviso de cambios que dispara la importación no vuelve a subir nada.
      lastPrint = fingerprint(await exportDoc(db))
      lastSync.value = new Date().toISOString()
      status.value = 'idle'
      error.value = ''
    } catch (e) {
      status.value = navigator.onLine ? 'error' : 'offline'
      error.value = e instanceof Error ? e.message : String(e)
    } finally {
      running = false
      if (again) {
        again = false
        schedule(300)
      }
    }
  }

  function schedule(ms = DEBOUNCE_MS) {
    clearTimeout(timer)
    timer = setTimeout(syncNow, ms)
  }

  function start() {
    if (started) return
    started = true
    sub = liveQuery(() => exportDoc(db)).subscribe({
      next: (d) => {
        if (lastPrint && fingerprint(d) !== lastPrint) schedule()
      },
      error: (e) => console.error('[sync]', e),
    })
    window.addEventListener('online', () => syncNow())
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') syncNow()
    })
    setInterval(() => document.visibilityState === 'visible' && syncNow(), POLL_MS)
    status.value = 'idle'
    void adoptOldCode().finally(syncNow)
  }

  /** Trae el progreso de un código GT- anterior y lo mezcla con el tuyo; nada se pierde. */
  async function bringOldGame(input: string): Promise<string | null> {
    const c = normalizeCode(input)
    if (!isValidCode(c)) return 'Ese código no tiene el formato GT-XXXX-XXXX-XXXX.'
    try {
      const res = await fetch('/api/partida', { headers: { 'x-partida': c } })
      if (!res.ok) return `El servidor respondió ${res.status}.`
      const old: unknown = await res.json()
      if (!isSaveDoc(old)) return 'El servidor devolvió una partida inválida.'
      if (!Object.values(old.records).some((r) => r.length)) return 'No hay progreso guardado con ese código.'
      await importDoc(db, merge(await exportDoc(db), old))
      await syncNow()
      return null
    } catch {
      return 'No hay conexión con el servidor.'
    }
  }

  /** Si este dispositivo tenía un código GT-, su progreso pasa a tu silla y el código se olvida. */
  async function adoptOldCode() {
    const old = loadCode()
    if (old && (await bringOldGame(old)) === null) storeCode(null)
  }

  /** Mezcla un archivo de partida con lo local (no borra nada que no esté borrado en ambos). */
  async function importFile(data: unknown) {
    if (!isSaveDoc(data)) throw new Error('El archivo no es una partida de esta app.')
    await importDoc(db, merge(await exportDoc(db), data as SaveDoc))
    schedule(300)
  }

  return { status, lastSync, error, start, syncNow, bringOldGame, importFile, stop: () => sub?.unsubscribe() }
})
