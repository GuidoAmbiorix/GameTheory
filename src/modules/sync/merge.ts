// Documento de partida y mezcla entre dispositivos. Sin dependencias: lo usan el navegador y la función del servidor.
// Regla: por cada registro gana el más reciente; un borrado (lápida) gana si es más nuevo que el registro.

export const SYNC_TABLES = ['progress', 'readingPos', 'missions', 'notes', 'bookmarks', 'profile', 'gameRecords', 'reviews', 'events', 'eventDone', 'goals'] as const
export type SyncTable = (typeof SYNC_TABLES)[number]
export type SyncRecord = Record<string, unknown>
/** Tablas añadidas después de la primera versión: pueden faltar en partidas guardadas antes. */
const OPTIONAL_TABLES = new Set<SyncTable>(['gameRecords', 'reviews', 'events', 'eventDone', 'goals'])

export interface Tombstone {
  key: string
  deletedAt: string
}

export interface SaveDoc {
  version: 1
  updatedAt: string
  records: Record<SyncTable, SyncRecord[]>
  tombstones: Tombstone[]
}

const str = (v: unknown) => (typeof v === 'string' ? v : String(v ?? ''))

export function recordKey(table: SyncTable, r: SyncRecord): string {
  switch (table) {
    case 'progress':
    case 'readingPos':
      return `${str(r.bookSlug)}#${str(r.chapter)}`
    case 'missions':
    case 'gameRecords':
    case 'reviews':
    case 'eventDone':
      return str(r.id)
    case 'notes':
    case 'bookmarks':
    case 'events':
    case 'goals':
      return str(r.uid)
    case 'profile':
      return str(r.key)
  }
}

/** Marca de tiempo que decide qué versión gana. */
export function stamp(table: SyncTable, r: SyncRecord): string {
  switch (table) {
    case 'progress':
      return str(r.readAt)
    case 'missions':
      return str(r.doneAt)
    case 'bookmarks':
      return str(r.createdAt)
    case 'gameRecords':
    case 'reviews':
    case 'eventDone':
      return str(r.at)
    default:
      return str(r.updatedAt)
  }
}

export const tombKey = (table: SyncTable, key: string) => `${table}:${key}`

export function emptyDoc(): SaveDoc {
  return {
    version: 1,
    updatedAt: new Date(0).toISOString(),
    records: { progress: [], readingPos: [], missions: [], notes: [], bookmarks: [], profile: [], gameRecords: [], reviews: [], events: [], eventDone: [], goals: [] },
    tombstones: [],
  }
}

export function isSaveDoc(x: unknown): x is SaveDoc {
  if (typeof x !== 'object' || x === null) return false
  const o = x as Record<string, unknown>
  if (o.version !== 1 || !Array.isArray(o.tombstones) || typeof o.records !== 'object' || o.records === null) return false
  const rec = o.records as Record<string, unknown>
  return SYNC_TABLES.every((t) =>
    rec[t] === undefined ? OPTIONAL_TABLES.has(t) : Array.isArray(rec[t]) && (rec[t] as unknown[]).every((r) => typeof r === 'object' && r !== null),
  )
}

function pick(table: SyncTable, a: SyncRecord, b: SyncRecord): SyncRecord {
  const winner = stamp(table, b) > stamp(table, a) ? b : a
  // Lo leído de un capítulo nunca retrocede, aunque gane la posición de otro dispositivo.
  if (table === 'readingPos') return { ...winner, maxRatio: Math.max(Number(a.maxRatio) || 0, Number(b.maxRatio) || 0) }
  return winner
}

export function merge(a: SaveDoc, b: SaveDoc): SaveDoc {
  const tombs = new Map<string, string>()
  for (const t of [...a.tombstones, ...b.tombstones]) {
    if (!t?.key) continue
    const prev = tombs.get(t.key)
    if (!prev || t.deletedAt > prev) tombs.set(t.key, t.deletedAt)
  }

  const out = emptyDoc()
  for (const table of SYNC_TABLES) {
    const byKey = new Map<string, SyncRecord>()
    for (const r of [...(a.records[table] ?? []), ...(b.records[table] ?? [])]) {
      const k = recordKey(table, r)
      if (!k) continue
      const prev = byKey.get(k)
      byKey.set(k, prev ? pick(table, prev, r) : r)
    }
    out.records[table] = [...byKey.entries()]
      .filter(([k, r]) => {
        const dead = tombs.get(tombKey(table, k))
        return !dead || stamp(table, r) > dead
      })
      .sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0))
      .map(([, r]) => r)
  }
  out.tombstones = [...tombs.entries()].sort(([x], [y]) => (x < y ? -1 : 1)).map(([key, deletedAt]) => ({ key, deletedAt }))
  out.updatedAt = [a.updatedAt, b.updatedAt].sort().pop()!
  return out
}

/** Huella del contenido (sin la fecha del documento), para saber si algo cambió. */
export const fingerprint = (d: SaveDoc) => JSON.stringify([d.records, d.tombstones])
