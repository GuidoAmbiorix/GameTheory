import { describe, expect, it } from 'vitest'
import { emptyDoc, fingerprint, isSaveDoc, merge, type SaveDoc } from '@/modules/sync/merge'
import { newCode, normalizeCode, isValidCode } from '@/modules/sync/code'

function doc(patch: Partial<SaveDoc['records']>, tombstones: SaveDoc['tombstones'] = []): SaveDoc {
  const d = emptyDoc()
  return { ...d, records: { ...d.records, ...patch }, tombstones }
}

describe('mezcla de partidas', () => {
  it('conserva registros que solo están en un lado', () => {
    const a = doc({ progress: [{ bookSlug: 'a', chapter: 1, readAt: '2026-01-01' }] })
    const b = doc({ missions: [{ id: 'a#1#0', doneAt: '2026-01-02' }] })
    const m = merge(a, b)
    expect(m.records.progress).toHaveLength(1)
    expect(m.records.missions).toHaveLength(1)
  })

  it('gana la versión más reciente de una nota', () => {
    const a = doc({ notes: [{ uid: 'n1', text: 'vieja', updatedAt: '2026-01-01' }] })
    const b = doc({ notes: [{ uid: 'n1', text: 'nueva', updatedAt: '2026-01-05' }] })
    expect(merge(a, b).records.notes[0].text).toBe('nueva')
    expect(merge(b, a).records.notes[0].text).toBe('nueva')
  })

  it('una lápida más nueva borra el registro; una más vieja no', () => {
    const rec = { bookSlug: 'a', chapter: 1, readAt: '2026-01-03' }
    const newer = doc({}, [{ key: 'progress:a#1', deletedAt: '2026-01-04' }])
    const older = doc({}, [{ key: 'progress:a#1', deletedAt: '2026-01-02' }])
    expect(merge(doc({ progress: [rec] }), newer).records.progress).toHaveLength(0)
    expect(merge(doc({ progress: [rec] }), older).records.progress).toHaveLength(1)
    expect(merge(doc({ progress: [rec] }), newer).tombstones).toHaveLength(1)
  })

  it('lo leído de un capítulo nunca retrocede', () => {
    const a = doc({ readingPos: [{ bookSlug: 'a', chapter: 1, ratio: 0.9, maxRatio: 0.9, updatedAt: '2026-01-01' }] })
    const b = doc({ readingPos: [{ bookSlug: 'a', chapter: 1, ratio: 0.1, maxRatio: 0.2, updatedAt: '2026-01-02' }] })
    const r = merge(a, b).records.readingPos[0]
    expect(r.ratio).toBe(0.1)
    expect(r.maxRatio).toBe(0.9)
  })

  it('el resultado no depende del orden', () => {
    const a = doc({ progress: [{ bookSlug: 'b', chapter: 2, readAt: '2' }, { bookSlug: 'a', chapter: 1, readAt: '1' }] })
    const b = doc({ progress: [{ bookSlug: 'c', chapter: 1, readAt: '3' }] }, [{ key: 'notes:x', deletedAt: '5' }])
    expect(fingerprint(merge(a, b))).toBe(fingerprint(merge(b, a)))
    expect(fingerprint(merge(merge(a, b), b))).toBe(fingerprint(merge(a, b)))
  })

  it('reconoce documentos válidos', () => {
    expect(isSaveDoc(emptyDoc())).toBe(true)
    expect(isSaveDoc({ version: 1, records: {}, tombstones: [] })).toBe(false)
    expect(isSaveDoc(null)).toBe(false)
  })
})

describe('código de partida', () => {
  it('genera códigos válidos y distintos', () => {
    const a = newCode()
    expect(a).toMatch(/^GT-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/)
    expect(isValidCode(a)).toBe(true)
    expect(newCode()).not.toBe(a)
  })
  it('normaliza lo que se escribe a mano', () => {
    expect(normalizeCode(' gt-abcd-efgh-jkmn ')).toBe('GT-ABCD-EFGH-JKMN')
    expect(normalizeCode('abcdefghjkmn')).toBe('GT-ABCD-EFGH-JKMN')
    expect(isValidCode('GT-ABCD-EFGH')).toBe(false)
  })
})
