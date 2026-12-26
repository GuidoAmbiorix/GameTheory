import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { db } from '@/db/database'
import { addNote } from '@/db/queries'
import { emptyDoc, merge, type SaveDoc } from '@/modules/sync/merge'
import { useSyncStore } from '@/stores/sync'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] })
  setActivePinia(createPinia())
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('una nota escrita mientras responde el servidor se conserva y sube en la vuelta siguiente', async () => {
  // El servidor ya tiene algo de otro dispositivo: obliga a importar.
  let server: SaveDoc = emptyDoc()
  server.records.progress = [{ bookSlug: 'x', chapter: 1, readAt: '2026-01-01T00:00:00Z' }]
  let calls = 0
  vi.stubGlobal('fetch', async (_url: string, o: { body: string }) => {
    server = merge(server, JSON.parse(o.body))
    if (++calls === 1) await addNote({ text: 'escrita en vuelo' })
    return Response.json(server)
  })
  const sync = useSyncStore()
  sync.start()
  await vi.waitFor(() => expect(sync.lastSync).toBeTruthy())
  expect(await db.progress.count()).toBe(1)
  expect((await db.notes.toArray()).map((n) => n.text)).toEqual(['escrita en vuelo'])

  await vi.advanceTimersByTimeAsync(4000)
  await vi.waitFor(() => expect(server.records.notes).toHaveLength(1))
  await vi.waitFor(() => expect(sync.status).toBe('idle'))
  // Ya iguales, no se queda sincronizando en bucle.
  await vi.advanceTimersByTimeAsync(20_000)
  expect(calls).toBe(2)
  sync.stop()
})
