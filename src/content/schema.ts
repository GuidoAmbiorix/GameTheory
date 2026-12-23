// Tipos del contenido de los libros y validadores.
// El contenido vive en JSON (src/content) y solo entra a la base de datos si pasa estas validaciones.

export type Color = 'red' | 'teal' | 'gold' | 'violet'

export interface MatrixDiagram {
  type: 'matrix'
  caption?: string
  rowLabel: string
  colLabel: string
  rows: string[]
  cols: string[]
  cells: { text: string; mark?: 'best' | 'trap' }[][]
  note?: string
}
export interface TreeDiagram {
  type: 'tree'
  caption?: string
  root: string
  branches: { who: string; detail?: string; outcome: string; result: 'win' | 'lose' | 'risk' }[]
  note?: string
}
export interface BarsDiagram {
  type: 'bars'
  caption?: string
  bars: { label: string; value: string; pct: number; color?: Color }[]
  note?: string
}
export interface TableDiagram {
  type: 'table'
  caption?: string
  headers: string[]
  rows: string[][]
  note?: string
}
/** Esquema de anatomía rotulado con números, como en un libro de salud. */
export interface AnatomyDiagram {
  type: 'anatomy'
  view: 'externa' | 'interna'
  caption?: string
  labels: string[]
  note?: string
}
export type Diagram = AnatomyDiagram | MatrixDiagram | TreeDiagram | BarsDiagram | TableDiagram

export interface Idea {
  title: string
  story?: string
  simple: string
  lesson: string
  life: string
  crossRef?: string
  diagram?: Diagram
}
export interface CaseStudy {
  title: string
  setup: string
  steps: string[]
  solution: string
  life?: string
  diagram?: Diagram
}
export interface Exercise {
  id: string
  statement: string
  solution: string[]
  source?: string
}
export interface Rule {
  label: string
  text: string
  note?: string
}
/**
 * Escena para leer a oscuras: frases, decisiones y palabras sueltas que se aceleran hasta el negro (`rush`).
 * `{él|ella}` cambia según con quién se imagine; la primera forma es la masculina.
 */
export type Beat = string | { rush: string[] } | { options: { label: string; beats: Beat[] }[] }
/** Lección aplicada: se imagina, se entiende y se lleva a la vida. */
export interface Applied {
  /** Escena corta, en el papel. No se usa si el capítulo tiene `immersion`. */
  scene?: string[]
  why: { title: string; text: string }[]
  steps: string[]
  say: { title: string; text: string }[]
  avoid: string
}
export interface Chapter {
  number: number
  title: string
  centralIdea: string
  centralNote?: string
  lede: string
  simple: string[]
  rules: Rule[]
  ideas: Idea[]
  case?: CaseStudy
  applied?: Applied
  immersion?: Beat[]
  leaderChecks: { title: string; text: string }[]
  morals: { title: string; text: string }[]
  keyTerms: string[]
  exercises: Exercise[]
}
export interface Book {
  slug: string
  title: string
  titleEs?: string
  author: string
  year?: number
  level: LevelNumber
  order: number
  version: number
  sourceNote?: string
  intro: string
  whyItMatters: string
  chapters: Chapter[]
}
export interface Concept {
  slug: string
  term: string
  english?: string
  definition: string
}
export type LevelNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16
export const LEVELS: readonly LevelNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]
export interface Level {
  level: LevelNumber
  title: string
  subtitle: string
  intro: string
  outcomes: string[]
  books: string[]
  capstone: { title: string; text: string; cases: { title: string; text: string }[] }
}
export interface Curriculum {
  title: string
  intro: string
  levels: Level[]
}
export interface ValidationIssue {
  path: string
  message: string
}

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)

class Checker {
  issues: ValidationIssue[] = []
  fail(path: string, message: string) {
    this.issues.push({ path, message })
  }
  str(o: Obj, k: string, path: string, optional = false): boolean {
    const v = o[k]
    if (v === undefined && optional) return true
    if (typeof v !== 'string' || v.trim() === '') {
      this.fail(path ? `${path}.${k}` : k, 'debe ser un texto no vacío')
      return false
    }
    return true
  }
  num(o: Obj, k: string, path: string, optional = false): boolean {
    const v = o[k]
    if (v === undefined && optional) return true
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      this.fail(path ? `${path}.${k}` : k, 'debe ser un número')
      return false
    }
    return true
  }
  arr(o: Obj, k: string, path: string, optional = false): unknown[] | null {
    const v = o[k]
    if (v === undefined && optional) return null
    if (!Array.isArray(v)) {
      this.fail(path ? `${path}.${k}` : k, 'debe ser una lista')
      return null
    }
    return v
  }
  strList(o: Obj, k: string, path: string, optional = false) {
    const a = this.arr(o, k, path, optional)
    a?.forEach((x, i) => {
      if (typeof x !== 'string' || x.trim() === '') this.fail(`${path}.${k}[${i}]`, 'debe ser un texto no vacío')
    })
  }
  titled(o: Obj, k: string, path: string) {
    this.arr(o, k, path)?.forEach((x, i) => {
      const p = `${path}.${k}[${i}]`
      if (!isObj(x)) return this.fail(p, 'debe ser un objeto')
      this.str(x, 'title', p)
      this.str(x, 'text', p)
    })
  }
}

const COLORS = ['red', 'teal', 'gold', 'violet']

function checkBeats(c: Checker, beats: unknown, path: string) {
  if (!Array.isArray(beats) || !beats.length) return c.fail(path, 'debe ser una lista con contenido')
  beats.forEach((b: unknown, i) => {
    const q = `${path}[${i}]`
    if (typeof b === 'string') {
      if (!b.trim()) c.fail(q, 'frase vacía')
      if (/[{}]/.test(b.replace(/\{[^{}|]*\|[^{}|]*\}/g, ''))) c.fail(q, 'variante {a|b} mal escrita')
    } else if (!isObj(b)) c.fail(q, 'debe ser una frase o un objeto')
    else if ('rush' in b) c.strList(b, 'rush', q)
    else if (Array.isArray(b.options) && b.options.length >= 2) {
      b.options.forEach((o: unknown, j) => {
        if (!isObj(o)) return c.fail(`${q}.options[${j}]`, 'debe ser un objeto')
        c.str(o, 'label', `${q}.options[${j}]`)
        checkBeats(c, o.beats, `${q}.options[${j}].beats`)
      })
    } else c.fail(q, 'paso desconocido')
  })
}

function checkDiagram(c: Checker, d: unknown, path: string) {
  if (!isObj(d)) return c.fail(path, 'debe ser un objeto')
  c.str(d, 'caption', path, true)
  c.str(d, 'note', path, true)
  switch (d.type) {
    case 'matrix': {
      c.str(d, 'rowLabel', path)
      c.str(d, 'colLabel', path)
      c.strList(d, 'rows', path)
      c.strList(d, 'cols', path)
      const rows = Array.isArray(d.rows) ? d.rows.length : 0
      const cols = Array.isArray(d.cols) ? d.cols.length : 0
      const cells = c.arr(d, 'cells', path)
      if (cells && cells.length !== rows) c.fail(`${path}.cells`, `debe tener ${rows} filas`)
      cells?.forEach((row, i) => {
        if (!Array.isArray(row) || row.length !== cols) return c.fail(`${path}.cells[${i}]`, `debe tener ${cols} celdas`)
        row.forEach((cell, j) => {
          const p = `${path}.cells[${i}][${j}]`
          if (!isObj(cell)) return c.fail(p, 'debe ser un objeto')
          c.str(cell, 'text', p)
          if (cell.mark !== undefined && cell.mark !== 'best' && cell.mark !== 'trap') c.fail(`${p}.mark`, 'debe ser best o trap')
        })
      })
      break
    }
    case 'tree': {
      c.str(d, 'root', path)
      c.arr(d, 'branches', path)?.forEach((b, i) => {
        const p = `${path}.branches[${i}]`
        if (!isObj(b)) return c.fail(p, 'debe ser un objeto')
        c.str(b, 'who', p)
        c.str(b, 'detail', p, true)
        c.str(b, 'outcome', p)
        if (!['win', 'lose', 'risk'].includes(b.result as string)) c.fail(`${p}.result`, 'debe ser win, lose o risk')
      })
      break
    }
    case 'bars': {
      c.arr(d, 'bars', path)?.forEach((b, i) => {
        const p = `${path}.bars[${i}]`
        if (!isObj(b)) return c.fail(p, 'debe ser un objeto')
        c.str(b, 'label', p)
        c.str(b, 'value', p)
        if (c.num(b, 'pct', p) && ((b.pct as number) < 0 || (b.pct as number) > 100)) c.fail(`${p}.pct`, 'debe estar entre 0 y 100')
        if (b.color !== undefined && !COLORS.includes(b.color as string)) c.fail(`${p}.color`, 'color no válido')
      })
      break
    }
    case 'anatomy': {
      if (d.view !== 'externa' && d.view !== 'interna') c.fail(`${path}.view`, 'debe ser externa o interna')
      c.strList(d, 'labels', path)
      break
    }
    case 'table': {
      c.strList(d, 'headers', path)
      const n = Array.isArray(d.headers) ? d.headers.length : 0
      c.arr(d, 'rows', path)?.forEach((r, i) => {
        if (!Array.isArray(r) || r.length !== n) c.fail(`${path}.rows[${i}]`, `debe tener ${n} columnas`)
      })
      break
    }
    default:
      c.fail(`${path}.type`, 'debe ser matrix, tree, bars, table o anatomy')
  }
}

export function validateBook(b: unknown, conceptSlugs: Set<string>): ValidationIssue[] {
  const c = new Checker()
  if (!isObj(b)) return [{ path: '', message: 'el libro debe ser un objeto' }]
  for (const k of ['slug', 'title', 'author', 'intro', 'whyItMatters']) c.str(b, k, '')
  c.str(b, 'titleEs', '', true)
  c.str(b, 'sourceNote', '', true)
  c.num(b, 'year', '', true)
  c.num(b, 'order', '')
  if (c.num(b, 'version', '') && (b.version as number) < 1) c.fail('version', 'debe ser 1 o mayor')
  if (!LEVELS.includes(b.level as LevelNumber)) c.fail('level', `debe ser un nivel del 1 al ${LEVELS.length}`)
  const chapters = c.arr(b, 'chapters', '')
  if (chapters && chapters.length === 0) c.fail('chapters', 'el libro debe tener al menos un capítulo')
  const seen = new Set<number>()
  const exIds = new Set<string>()
  chapters?.forEach((ch, i) => {
    const p = `chapters[${i}]`
    if (!isObj(ch)) return c.fail(p, 'debe ser un objeto')
    if (c.num(ch, 'number', p)) {
      if (seen.has(ch.number as number)) c.fail(`${p}.number`, `capítulo ${ch.number} repetido`)
      seen.add(ch.number as number)
    }
    for (const k of ['title', 'centralIdea', 'lede']) c.str(ch, k, p)
    c.str(ch, 'centralNote', p, true)
    c.strList(ch, 'simple', p)
    c.arr(ch, 'rules', p)?.forEach((r, j) => {
      const q = `${p}.rules[${j}]`
      if (!isObj(r)) return c.fail(q, 'debe ser un objeto')
      c.str(r, 'label', q)
      c.str(r, 'text', q)
      c.str(r, 'note', q, true)
    })
    const ideas = c.arr(ch, 'ideas', p)
    if (ideas && ideas.length === 0) c.fail(`${p}.ideas`, 'el capítulo debe tener al menos una idea')
    ideas?.forEach((idea, j) => {
      const q = `${p}.ideas[${j}]`
      if (!isObj(idea)) return c.fail(q, 'debe ser un objeto')
      for (const k of ['title', 'simple', 'lesson', 'life']) c.str(idea, k, q)
      c.str(idea, 'story', q, true)
      c.str(idea, 'crossRef', q, true)
      if (idea.diagram !== undefined) checkDiagram(c, idea.diagram, `${q}.diagram`)
    })
    if (ch.case !== undefined) {
      const q = `${p}.case`
      if (!isObj(ch.case)) c.fail(q, 'debe ser un objeto')
      else {
        for (const k of ['title', 'setup', 'solution']) c.str(ch.case, k, q)
        c.str(ch.case, 'life', q, true)
        c.strList(ch.case, 'steps', q)
        if (ch.case.diagram !== undefined) checkDiagram(c, ch.case.diagram, `${q}.diagram`)
      }
    }
    if (ch.applied !== undefined) {
      const q = `${p}.applied`
      if (!isObj(ch.applied)) c.fail(q, 'debe ser un objeto')
      else {
        if (ch.immersion === undefined) c.strList(ch.applied, 'scene', q)
        c.titled(ch.applied, 'why', q)
        c.strList(ch.applied, 'steps', q)
        c.titled(ch.applied, 'say', q)
        c.str(ch.applied, 'avoid', q)
      }
    }
    if (ch.immersion !== undefined) checkBeats(c, ch.immersion, `${p}.immersion`)
    c.titled(ch, 'leaderChecks', p)
    c.titled(ch, 'morals', p)
    c.arr(ch, 'keyTerms', p)?.forEach((t, j) => {
      if (typeof t !== 'string' || !conceptSlugs.has(t)) c.fail(`${p}.keyTerms[${j}]`, `concepto desconocido: ${String(t)}`)
    })
    c.arr(ch, 'exercises', p)?.forEach((e, j) => {
      const q = `${p}.exercises[${j}]`
      if (!isObj(e)) return c.fail(q, 'debe ser un objeto')
      if (c.str(e, 'id', q)) {
        if (exIds.has(e.id as string)) c.fail(`${q}.id`, `ejercicio ${e.id} repetido`)
        exIds.add(e.id as string)
      }
      c.str(e, 'statement', q)
      c.str(e, 'source', q, true)
      c.strList(e, 'solution', q)
    })
  })
  return c.issues
}

export function validateConcepts(list: unknown): ValidationIssue[] {
  const c = new Checker()
  if (!Array.isArray(list)) return [{ path: '', message: 'el glosario debe ser una lista' }]
  const seen = new Set<string>()
  list.forEach((x, i) => {
    const p = `[${i}]`
    if (!isObj(x)) return c.fail(p, 'debe ser un objeto')
    if (c.str(x, 'slug', p)) {
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(x.slug as string)) c.fail(`${p}.slug`, 'solo minúsculas, números y guiones')
      if (seen.has(x.slug as string)) c.fail(`${p}.slug`, `concepto ${x.slug} repetido`)
      seen.add(x.slug as string)
    }
    c.str(x, 'term', p)
    c.str(x, 'english', p, true)
    c.str(x, 'definition', p)
  })
  return c.issues
}

/** Libros del currículo que todavía no existen se reportan aparte (no son error: se muestran "en preparación"). */
export function validateCurriculum(cur: unknown, bookSlugs: Set<string>): { issues: ValidationIssue[]; missingBooks: string[] } {
  const c = new Checker()
  const missing: string[] = []
  if (!isObj(cur)) return { issues: [{ path: '', message: 'el currículo debe ser un objeto' }], missingBooks: [] }
  c.str(cur, 'title', '')
  c.str(cur, 'intro', '')
  const levels = c.arr(cur, 'levels', '')
  levels?.forEach((l, i) => {
    const p = `levels[${i}]`
    if (!isObj(l)) return c.fail(p, 'debe ser un objeto')
    if (l.level !== i + 1) c.fail(`${p}.level`, `debe ser ${i + 1}`)
    for (const k of ['title', 'subtitle', 'intro']) c.str(l, k, p)
    c.strList(l, 'outcomes', p)
    c.strList(l, 'books', p)
    if (Array.isArray(l.books)) for (const s of l.books) if (typeof s === 'string' && !bookSlugs.has(s)) missing.push(s)
    const cap = l.capstone
    if (!isObj(cap)) c.fail(`${p}.capstone`, 'debe ser un objeto')
    else {
      c.str(cap, 'title', `${p}.capstone`)
      c.str(cap, 'text', `${p}.capstone`)
      c.titled(cap, 'cases', `${p}.capstone`)
    }
  })
  return { issues: c.issues, missingBooks: missing }
}
