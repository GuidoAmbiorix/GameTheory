import type { BookmarkRow, GTDatabase, NoteRow, ProgressRow } from './database'

export interface UserBackup {
  app: 'game-theory'
  version: 1
  exportedAt: string
  progress: ProgressRow[]
  notes: NoteRow[]
  bookmarks: BookmarkRow[]
}

export async function exportUserData(db: GTDatabase): Promise<UserBackup> {
  return {
    app: 'game-theory',
    version: 1,
    exportedAt: new Date().toISOString(),
    progress: await db.progress.toArray(),
    notes: await db.notes.toArray(),
    bookmarks: await db.bookmarks.toArray(),
  }
}

function isBackup(x: unknown): x is UserBackup {
  if (typeof x !== 'object' || x === null) return false
  const o = x as Record<string, unknown>
  return o.app === 'game-theory' && Array.isArray(o.progress) && Array.isArray(o.notes) && Array.isArray(o.bookmarks)
}

/**
 * `replace` borra tu progreso, notas y marcadores actuales y deja los del archivo.
 * `merge` conserva lo actual y agrega lo del archivo (las notas y marcadores entran como nuevos).
 */
export async function importUserData(db: GTDatabase, data: unknown, mode: 'merge' | 'replace') {
  if (!isBackup(data)) throw new Error('El archivo no es un respaldo de Game Theory.')
  const strip = <T extends { id?: number }>(rows: T[]) => rows.map(({ id: _id, ...rest }) => rest as T)
  await db.transaction('rw', [db.progress, db.notes, db.bookmarks], async () => {
    if (mode === 'replace') {
      await db.progress.clear()
      await db.notes.clear()
      await db.bookmarks.clear()
    }
    await db.progress.bulkPut(data.progress)
    await db.notes.bulkAdd(strip(data.notes))
    await db.bookmarks.bulkAdd(strip(data.bookmarks))
  })
  return { progress: data.progress.length, notes: data.notes.length, bookmarks: data.bookmarks.length }
}
