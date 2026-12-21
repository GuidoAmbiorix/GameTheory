import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import { GTDatabase } from '@/db/database'
import { exportDoc, importDoc } from '@/modules/sync/doc'
import { merge } from '@/modules/sync/merge'

const dbs: GTDatabase[] = []
const open = (name: string) => {
  const d = new GTDatabase(name)
  dbs.push(d)
  return d
}
afterEach(async () => {
  for (const d of dbs.splice(0)) await d.delete()
})

describe('partida entre dos dispositivos', () => {
  it('lleva progreso, notas y misiones de uno a otro', async () => {
    const pc = open('pc')
    const phone = open('phone')
    await pc.progress.put({ bookSlug: 'a', chapter: 1, readAt: '2026-01-01' })
    await pc.notes.add({ text: 'idea', bookSlug: 'a', chapter: 1, createdAt: 'x', updatedAt: '2026-01-01' })
    await phone.missions.put({ id: 'a#1#0', bookSlug: 'a', chapter: 1, idea: 0, level: 1, doneAt: '2026-01-02' })

    const merged = merge(await exportDoc(pc), await exportDoc(phone))
    await importDoc(phone, merged)
    await importDoc(pc, merged)

    for (const d of [pc, phone]) {
      expect(await d.progress.count()).toBe(1)
      expect((await d.notes.toArray()).map((n) => n.text)).toEqual(['idea'])
      expect(await d.missions.count()).toBe(1)
    }
    // La nota es la misma en ambos (mismo uid), aunque el id local sea propio de cada uno.
    expect((await pc.notes.toArray())[0].uid).toBe((await phone.notes.toArray())[0].uid)
  })

  it('las notas existentes conservan su id local al importar', async () => {
    const d = open('keep')
    const id = await d.notes.add({ text: 'a', createdAt: 'x', updatedAt: '2026-01-01' })
    const doc = await exportDoc(d)
    doc.records.notes[0] = { ...doc.records.notes[0], text: 'b', updatedAt: '2026-02-01' }
    await importDoc(d, doc)
    expect(await d.notes.get(id)).toMatchObject({ text: 'b' })
  })
})
