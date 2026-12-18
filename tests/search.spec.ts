import { describe, it, expect } from 'vitest'
import { search } from '@/modules/search/useSearch'
import { normalize } from '@/modules/search/normalize'
import type { Book, Concept } from '@/content/schema'

const concepts: Concept[] = [
  { slug: 'equilibrio-de-nash', term: 'Equilibrio de Nash', english: 'Nash equilibrium', definition: 'Nadie gana cambiando solo.' },
  { slug: 'compromiso', term: 'Compromiso', definition: 'Atarse las manos para que la amenaza sea creíble.' },
]
const books: Book[] = [
  {
    slug: 'demo',
    title: 'Demo',
    author: 'A',
    level: 1,
    order: 1,
    version: 1,
    intro: 'x',
    whyItMatters: 'y',
    chapters: [
      {
        number: 1,
        title: 'Razonar hacia atrás',
        centralIdea: 'Mira adelante',
        lede: 'l',
        simple: [],
        rules: [],
        ideas: [{ title: 'La pelota de Lucy', story: 'Charlie confía en una amenaza poco creíble.', simple: 's', lesson: 'l', life: 'v' }],
        leaderChecks: [],
        morals: [],
        keyTerms: [],
        exercises: [],
      },
    ],
  },
]

describe('normalize', () => {
  it('quita tildes y mayúsculas', () => expect(normalize('Acción ÁRBOL')).toBe('accion arbol'))
})

describe('search', () => {
  it('ignora tildes y prioriza títulos', () => {
    const r = search('atras', books, concepts)
    expect(r[0]).toMatchObject({ kind: 'chapter', route: '/libro/demo/1' })
  })
  it('encuentra conceptos por su nombre en inglés', () => {
    expect(search('nash equilibrium', books, concepts)[0].route).toBe('/concepto/equilibrio-de-nash')
  })
  it('busca dentro de las ideas y de las definiciones', () => {
    const kinds = search('creible', books, concepts).map((h) => h.kind).sort()
    expect(kinds).toEqual(['concept', 'idea'])
  })
  it('no busca con menos de 2 letras', () => expect(search('a', books, concepts)).toEqual([]))
})
