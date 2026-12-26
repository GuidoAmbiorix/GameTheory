import { describe, expect, it } from 'vitest'
import japones from '@/content/idiomas/japones.json'
import { lessonsOf, phrasesOf, validateCourse, type Course } from '@/modules/languages/course'
import { cardsOf, dueCards, grade, NEW_LETTERS, NEW_PHRASES, STEPS } from '@/modules/languages/srs'
import { betScore, claims, prices, priceStars, quizzes, secretStars } from '@/modules/languages/games/logic'
import type { ReviewRow } from '@/db/database'

const course = japones as unknown as Course
const now = new Date(2026, 11, 26, 12)
const today = '2026-12-26'
const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646

describe('curso de japonés', () => {
  it('cumple el formato común a todos los idiomas', () => expect(validateCourse(course)).toEqual([]))
  it('sus frases no dejan contracciones sin hacer', () => {
    const bad = lessonsOf(course).flatMap(phrasesOf).map((p) => p.es).filter((t) => / (a|de) el [a-zñ]/.test(t))
    expect(bad).toEqual([])
  })
})

describe('repaso espaciado', () => {
  it('acertar aleja, fallar reinicia y nunca pasa del último escalón', () => {
    const a = grade(undefined, 'x', 'bien', now, today)
    expect(a).toMatchObject({ box: 1, due: '2026-12-27', since: today })
    expect(grade(a, 'x', 'facil', now, today)).toMatchObject({ box: 3, due: '2027-01-02' })
    expect(grade({ ...a, box: STEPS.length - 1 }, 'x', 'facil', now, today).box).toBe(STEPS.length - 1)
    expect(grade({ ...a, box: 5 }, 'x', 'no', now, today)).toMatchObject({ box: 0, due: today })
  })
  it('limita lo nuevo por día y solo trae frases de lecciones hechas', () => {
    const none = cardsOf(course, new Set())
    expect(none.every((c) => c.type === 'letra')).toBe(true)
    const cards = cardsOf(course, new Set(lessonsOf(course).slice(0, 5).map((l) => l.id)))
    expect(new Set(cards.map((c) => c.id)).size).toBe(cards.length)
    const { due, fresh } = dueCards(cards, [], today)
    expect(due).toEqual([])
    expect(fresh.filter((c) => c.type === 'letra')).toHaveLength(NEW_LETTERS)
    expect(fresh.filter((c) => c.type === 'frase')).toHaveLength(NEW_PHRASES)
    const rows: ReviewRow[] = fresh.map((c) => grade(undefined, c.id, 'bien', now, today))
    expect(dueCards(cards, rows, today)).toEqual({ due: [], fresh: [] })
    expect(dueCards(cards, rows, '2026-12-27').due).toHaveLength(rows.length)
  })
})

describe('juegos de idioma', () => {
  const pool = cardsOf(course, new Set(lessonsOf(course).slice(0, 5).map((l) => l.id))).filter((c) => c.type === 'frase')
  it('apostar tu seguridad real es lo que más paga', () => {
    for (const real of [0.25, 0.5, 0.75]) {
      const mean = (p: number) => real * betScore(p, true) + (1 - real) * betScore(p, false)
      const best = [0.25, 0.5, 0.75, 1].sort((a, b) => mean(b) - mean(a))[0]
      expect(best).toBe(real)
    }
  })
  it('cada pregunta trae la respuesta y opciones distintas', () => {
    for (const q of quizzes(pool, 8, seeded(7))) {
      expect(q.options).toContain(q.card.es)
      expect(new Set(q.options).size).toBe(4)
    }
  })
  it('un farol nunca dice el significado verdadero', () => {
    for (let s = 1; s < 30; s++) for (const c of claims(pool, 8, seeded(s))) expect(c.lie).toBe(c.says !== c.card.es)
  })
  it('el mercado da seis precios distintos y premia el más barato', () => {
    const all = prices(seeded(3))
    expect(new Set(all).size).toBe(6)
    expect(priceStars(all, Math.min(...all))).toBe(3)
    expect(priceStars(all, Math.max(...all))).toBe(0)
  })
  it('el secreto siempre se puede deducir', () => {
    expect(course.secret.items.length).toBeGreaterThan(8)
    expect(secretStars(false, 1)).toBe(0)
    expect(secretStars(true, 4)).toBe(3)
  })
})
