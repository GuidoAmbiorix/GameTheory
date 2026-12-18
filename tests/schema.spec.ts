import { describe, it, expect } from 'vitest'
import { validateBook, validateConcepts, validateCurriculum, type Book } from '@/content/schema'

const concepts = new Set(['equilibrio-de-nash'])

function book(): Book {
  return {
    slug: 'demo',
    title: 'Demo',
    author: 'Autor',
    level: 1,
    order: 1,
    version: 1,
    intro: 'Intro',
    whyItMatters: 'Porque sí',
    chapters: [
      {
        number: 1,
        title: 'Cap 1',
        centralIdea: 'Idea',
        lede: 'Lede',
        simple: ['Simple'],
        rules: [],
        ideas: [{ title: 'I', story: 'S', simple: 'Si', lesson: 'L', life: 'V' }],
        leaderChecks: [{ title: 'T', text: 'X' }],
        morals: [{ title: 'T', text: 'X' }],
        keyTerms: ['equilibrio-de-nash'],
        exercises: [],
      },
    ],
  }
}

describe('validateBook', () => {
  it('acepta un libro válido', () => {
    expect(validateBook(book(), concepts)).toEqual([])
  })
  it('reporta título faltante', () => {
    const b = book() as Partial<Book>
    delete b.title
    expect(validateBook(b, concepts).map((i) => i.path)).toContain('title')
  })
  it('reporta concepto desconocido', () => {
    const b = book()
    b.chapters[0].keyTerms = ['no-existe']
    expect(validateBook(b, concepts)[0].path).toBe('chapters[0].keyTerms[0]')
  })
  it('reporta matriz con filas inconsistentes', () => {
    const b = book()
    b.chapters[0].ideas[0].diagram = { type: 'matrix', rowLabel: 'F', colLabel: 'C', rows: ['A', 'B'], cols: ['X'], cells: [[{ text: '1,1' }]] }
    expect(validateBook(b, concepts).some((i) => i.path.endsWith('diagram.cells'))).toBe(true)
  })
  it('reporta capítulos repetidos', () => {
    const b = book()
    b.chapters.push({ ...b.chapters[0] })
    expect(validateBook(b, concepts).some((i) => i.message.includes('repetido'))).toBe(true)
  })
  it('reporta barras fuera de escala', () => {
    const b = book()
    b.chapters[0].ideas[0].diagram = { type: 'bars', bars: [{ label: 'a', value: '120%', pct: 120 }] }
    expect(validateBook(b, concepts).some((i) => i.path.endsWith('pct'))).toBe(true)
  })
})

describe('validateConcepts', () => {
  it('rechaza slugs con acentos o repetidos', () => {
    const issues = validateConcepts([
      { slug: 'acción', term: 'Acción', definition: 'd' },
      { slug: 'x', term: 'X', definition: 'd' },
      { slug: 'x', term: 'X', definition: 'd' },
    ])
    expect(issues.length).toBe(2)
  })
})

describe('validateCurriculum', () => {
  it('separa libros faltantes de errores', () => {
    const cur = {
      title: 'GT',
      intro: 'i',
      levels: [{ level: 1, title: 't', subtitle: 's', intro: 'i', outcomes: ['o'], books: ['demo', 'futuro'], capstone: { title: 'c', text: 't', cases: [] } }],
    }
    const r = validateCurriculum(cur, new Set(['demo']))
    expect(r.issues).toEqual([])
    expect(r.missingBooks).toEqual(['futuro'])
  })
})
