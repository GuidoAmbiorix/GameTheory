import { defineStore } from 'pinia'
import { ref } from 'vue'
import { liveQuery, type Subscription } from 'dexie'
import { db } from '@/db/database'
import { exportDoc, importDoc } from '@/modules/sync/doc'
import { fingerprint, isSaveDoc, merge, type SaveDoc } from '@/modules/sync/merge'
import { isValidCode, loadCode, newCode, normalizeCode, storeCode } from '@/modules/sync/code'

export type SyncStatus = 'off' | 'idle' | 'syncing' | 'offline' | 'error'

const DEBOUNCE_MS = 4000
const POLL_MS = 120_000

/**
 * Sincroniza la partida local (Dexie) con el servidor. La base local siempre manda en el día a día:
 * la app funciona sin red y los cambios se suben unos segundos después, o al volver la conexión.
 */
export const useSyncStore = defineStore('sync', () => {
  const code = ref<string | null>(loadCode())
  const status = ref<SyncStatus>(code.value ? 'idle' : 'off')
  const lastSync = ref<string | null>(null)
  const error = ref('')

  let lastPrint = ''
  let timer: ReturnType<typeof setTimeout> | undefined
  let running = false
  let again = false
  let started = false
  let sub: Subscription | undefined

  async function syncNow() {
    if (!code.value) return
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
        headers: { 'content-type': 'application/json', 'x-partida': code.value },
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
        if (code.value && lastPrint && fingerprint(d) !== lastPrint) schedule()
      },
      error: (e) => console.error('[sync]', e),
    })
    window.addEventListener('online', () => syncNow())
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') syncNow()
    })
    setInterval(() => document.visibilityState === 'visible' && syncNow(), POLL_MS)
    syncNow()
  }

  function use(c: string) {
    code.value = c
    storeCode(c)
    status.value = 'idle'
    lastPrint = ''
    return syncNow()
  }

  /** Crea una partida nueva con lo que ya tienes en este dispositivo. */
  function createGame() {
    return use(newCode())
  }

  /** Une este dispositivo a una partida existente; lo local se mezcla con lo guardado, nada se pierde. */
  async function joinGame(input: string): Promise<string | null> {
    const c = normalizeCode(input)
    if (!isValidCode(c)) return 'Ese código no tiene el formato GT-XXXX-XXXX-XXXX.'
    await use(c)
    return status.value === 'error' ? error.value : null
  }

  /** Desconecta este dispositivo. Los datos locales se quedan. */
  function leave() {
    clearTimeout(timer)
    code.value = null
    storeCode(null)
    status.value = 'off'
    lastPrint = ''
  }

  /** Mezcla un archivo de partida con lo local (no borra nada que no esté borrado en ambos). */
  async function importFile(data: unknown) {
    if (!isSaveDoc(data)) throw new Error('El archivo no es una partida de Game Theory.')
    await importDoc(db, merge(await exportDoc(db), data as SaveDoc))
    if (code.value) schedule(300)
  }

  return { code, status, lastSync, error, start, syncNow, createGame, joinGame, leave, importFile, stop: () => sub?.unsubscribe() }
})
