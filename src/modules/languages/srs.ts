import type { ReviewRow } from '@/db/database'
import { addDays } from '@/modules/shared/day'
import { phrasesOf, type Course, type Lesson } from './course'

// Repaso espaciado por escalones: cada acierto aleja la tarjeta; un fallo la devuelve al principio.
export const STEPS = [0, 1, 3, 7, 14, 30, 60, 120]
/** Tarjetas nuevas por día. Pocas letras: entran mientras hablas, no antes. */
export const NEW_LETTERS = 5
export const NEW_PHRASES = 8

export interface Card {
  id: string
  type: 'letra' | 'frase'
  t: string
  r?: string
  /** Español en las frases; pista en las letras. */
  es: string
}
export type Grade = 'no' | 'bien' | 'facil'

export function grade(row: ReviewRow | undefined, id: string, g: Grade, now: Date, today: string): ReviewRow {
  const box = g === 'no' ? 0 : Math.min(STEPS.length - 1, (row?.box ?? 0) + (g === 'facil' ? 2 : 1))
  return { id, box, due: addDays(today, STEPS[box]), since: row?.since ?? today, at: now.toISOString() }
}

const plain = (t: string) => t.replace(/\s/g, '')

/** Tarjetas de una lección: sus palabras y las frases que dices tú. Las historias solo dan palabras. */
export const lessonCards = (course: string, l: Lesson): Card[] =>
  [...l.words, ...(l.kind === 'historia' ? [] : phrasesOf(l).filter((p) => p.who === 'Tú'))].map((p) => ({ id: `${course}:frase:${plain(p.t)}`, type: 'frase' as const, t: p.t, r: p.r, es: p.es }))

/** Todo lo que puedes repasar: las letras del idioma y las frases de lecciones terminadas, sin repetir. */
export function cardsOf(c: Course, done: Set<string>): Card[] {
  // Primero las letras del manhwa, en su orden: con pocas ya se leen palabras.
  const first = c.comic?.chapters.flatMap((x) => x.letters) ?? []
  const rank = (t: string) => (first.includes(t) ? first.indexOf(t) : first.length)
  const letters: Card[] = c.letters.flatMap((d) => d.items).sort((a, b) => rank(a.t) - rank(b.t)).map((x) => ({ id: `${c.id}:letra:${x.t}`, type: 'letra' as const, t: x.t, r: x.r, es: x.hint }))
  const comic: Card[] = (c.comic?.chapters ?? []).filter((x) => done.has(x.id)).flatMap((x) => x.words.map((w) => ({ id: `${c.id}:frase:${plain(w.t)}`, type: 'frase' as const, ...w })))
  const phrases = c.levels.flatMap((l) => l.lessons).filter((l) => done.has(l.id)).flatMap((l) => lessonCards(c.id, l))
  return [...new Map([...comic, ...phrases, ...letters].map((x) => [x.id, x])).values()]
}

/** Lo que toca hoy: primero lo vencido, del más atrasado al más nuevo; después lo nuevo, mezclando frases y letras. */
export function dueCards(cards: Card[], rows: ReviewRow[], today: string): { due: Card[]; fresh: Card[] } {
  const by = new Map(rows.map((r) => [r.id, r]))
  const due = cards.filter((c) => (by.get(c.id)?.due ?? '9') <= today).sort((a, b) => by.get(a.id)!.due.localeCompare(by.get(b.id)!.due))
  const take = (type: Card['type'], limit: number) => {
    const mine = cards.filter((c) => c.type === type)
    const used = mine.filter((c) => by.get(c.id)?.since === today).length
    return mine.filter((c) => !by.has(c.id)).slice(0, Math.max(0, limit - used))
  }
  const [a, b] = [take('frase', NEW_PHRASES), take('letra', NEW_LETTERS)]
  const fresh: Card[] = []
  for (let i = 0; i < Math.max(a.length, b.length); i++) fresh.push(...a.slice(i, i + 1), ...b.slice(i, i + 1))
  return { due, fresh }
}
