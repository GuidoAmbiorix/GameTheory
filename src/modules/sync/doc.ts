import type { GTDatabase } from '@/db/database'
import { emptyDoc, fingerprint, merge, recordKey, SYNC_TABLES, type SaveDoc, type SyncRecord, type SyncTable } from './merge'

/** Lee tu partida local como documento. El `id` numérico de notas y marcadores es local y no viaja. */
export async function exportDoc(db: GTDatabase): Promise<SaveDoc> {
  const doc = emptyDoc()
  for (const t of SYNC_TABLES) {
    const rows = (await db.table(t).toArray()) as SyncRecord[]
    const local = t === 'notes' || t === 'bookmarks'
    doc.records[t] = rows
      .map((r) => (local ? (({ id: _id, ...rest }) => rest)(r) : r))
      .filter((r) => recordKey(t, r))
      .sort((a, b) => (recordKey(t, a) < recordKey(t, b) ? -1 : 1))
  }
  doc.tombstones = (await db.tombstones.toArray()).sort((a, b) => (a.key < b.key ? -1 : 1))
  doc.updatedAt = new Date().toISOString()
  return doc
}

/**
 * Deja la base local igual al documento. Notas y marcadores conservan su `id` local cuando ya existían
 * (así no se rompe una edición abierta); los nuevos reciben uno.
 */
export async function importDoc(db: GTDatabase, doc: SaveDoc) {
  const tables = [...SYNC_TABLES.map((t) => db.table(t)), db.tombstones]
  await db.transaction('rw', tables, async () => {
    for (const t of SYNC_TABLES) {
      const table = db.table(t)
      let rows = doc.records[t] ?? []
      if (t === 'notes' || t === 'bookmarks') {
        const ids = new Map(((await table.toArray()) as SyncRecord[]).map((r) => [r.uid as string, r.id as number]))
        rows = rows.map((r) => {
          const id = ids.get(r.uid as string)
          return id === undefined ? r : { ...r, id }
        })
      }
      await table.clear()
      if (rows.length) await table.bulkPut(rows)
    }
    await db.tombstones.clear()
    if (doc.tombstones.length) await db.tombstones.bulkPut(doc.tombstones)
  })
}

/**
 * Mezcla un documento con lo que hay ahora mismo en la base, todo en una transacción: lo que escribiste
 * mientras el servidor respondía no se pierde. Devuelve la huella final y si quedó algo local sin subir.
 */
export async function mergeDoc(db: GTDatabase, incoming: SaveDoc): Promise<{ print: string; pending: boolean }> {
  const tables = [...SYNC_TABLES.map((t) => db.table(t)), db.tombstones]
  return db.transaction('rw', tables, async () => {
    const current = await exportDoc(db)
    // En un empate gana lo recibido, igual que en el servidor: así los dos lados acaban iguales.
    const merged = merge(incoming, current)
    const print = fingerprint(merged)
    if (print !== fingerprint(current)) await importDoc(db, merged)
    return { print, pending: print !== fingerprint(merge(incoming, emptyDoc())) }
  })
}

export const sameContent = (a: SaveDoc, b: SaveDoc) => fingerprint(a) === fingerprint(b)
export type { SaveDoc, SyncTable }
