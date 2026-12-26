import { describe, expect, it } from 'vitest'
import { XP, gameXp, xpForLevel, levelFromXp, titleFor, starsFor, streakDays, computeCharacter, type CharacterInput } from '@/modules/rpg/rules'

describe('niveles', () => {
  it('la experiencia por nivel crece', () => {
    expect(xpForLevel(1)).toBe(100)
    expect(xpForLevel(4)).toBe(800)
  })
  it('convierte experiencia en nivel', () => {
    expect(levelFromXp(0)).toEqual({ level: 1, into: 0, need: 100 })
    expect(levelFromXp(99).level).toBe(1)
    expect(levelFromXp(100)).toEqual({ level: 2, into: 0, need: 283 })
    let prev = 0
    for (let xp = 0; xp < 50000; xp += 777) {
      const l = levelFromXp(xp).level
      expect(l).toBeGreaterThanOrEqual(prev)
      prev = l
    }
  })
  it('asigna títulos por tramos', () => {
    expect(titleFor(1)).toBe('Aprendiz')
    expect(titleFor(5)).toBe('Táctico')
    expect(titleFor(12)).toBe('Estratega')
    expect(titleFor(40)).toBe('Gran estratega')
  })
})

describe('estrellas', () => {
  it('sube con libros y misiones', () => {
    expect(starsFor(0, 4, 0)).toBe(0)
    expect(starsFor(2, 4, 0)).toBe(1)
    expect(starsFor(4, 4, 4)).toBe(2)
    expect(starsFor(4, 4, 5)).toBe(3)
    expect(starsFor(0, 0, 9)).toBe(0)
  })
})

describe('racha', () => {
  it('perdona un día libre por semana, no dos', () => {
    const at = (d: string) => `${d}T10:00:00`
    const now = new Date('2026-12-25T15:00:00') // viernes
    expect(streakDays(['2026-12-25', '2026-12-24', '2026-12-22', '2026-12-21'].map(at), now)).toBe(4)
    expect(streakDays(['2026-12-25', '2026-12-23', '2026-12-21'].map(at), now)).toBe(2)
    // Domingo y miércoles libres: son semanas distintas.
    expect(streakDays(['2026-12-25', '2026-12-24', '2026-12-22', '2026-12-21', '2026-12-19'].map(at), now)).toBe(5)
  })
  it('cuenta días seguidos hasta hoy o ayer', () => {
    const today = new Date('2026-12-21T15:00:00')
    expect(streakDays(['2026-12-21T08:00:00', '2026-12-20T22:00:00', '2026-12-19T10:00:00', '2026-12-16T10:00:00'], today)).toBe(3)
    expect(streakDays(['2026-12-20T10:00:00'], today)).toBe(1)
    expect(streakDays(['2026-12-18T10:00:00'], today)).toBe(0)
    expect(streakDays([], today)).toBe(0)
  })
})

describe('personaje', () => {
  const input: CharacterInput = {
    books: [
      { slug: 'a', level: 1, chapterCount: 2 },
      { slug: 'b', level: 1, chapterCount: 1 },
      { slug: 'c', level: 2, chapterCount: 3 },
    ],
    levels: [
      { level: 1, title: 'Decidir', outcomes: ['x', 'y'], books: ['a', 'b'] },
      { level: 2, title: 'Teoría', outcomes: ['z'], books: ['c', 'falta'] },
    ],
    read: [
      { bookSlug: 'a', chapter: 1, readAt: '2026-12-20T10:00:00' },
      { bookSlug: 'a', chapter: 2, readAt: '2026-12-21T10:00:00' },
      { bookSlug: 'c', chapter: 1, readAt: '2026-12-21T10:00:00' },
    ],
    positions: [
      { bookSlug: 'a', chapter: 1, maxRatio: 1, pagesEq: 10, updatedAt: '2026-12-20T10:00:00' },
      { bookSlug: 'a', chapter: 2, maxRatio: 0.5, pagesEq: 7, updatedAt: '2026-12-21T10:00:00' },
    ],
    missions: [{ level: 1, doneAt: '2026-12-21T10:00:00' }],
  }
  const now = new Date('2026-12-21T12:00:00')

  it('suma la experiencia de todas las fuentes', () => {
    const c = computeCharacter(input, now)
    // páginas: 10 + round(3.5)=4 → 14 · capítulos: 3 · libros: 1 (a) · misiones: 1
    expect(c.stats).toEqual({ pages: 14, chapters: 3, books: 1, missions: 1, gameXp: 0 })
    expect(c.xp).toBe(14 * XP.page + 3 * XP.chapter + 1 * XP.book + 1 * XP.mission)
  })
  it('arma ramas con habilidades y estrellas', () => {
    const c = computeCharacter(input, now)
    expect(c.branches[0]).toMatchObject({ level: 1, booksDone: 1, booksTotal: 2, missions: 1, stars: 1 })
    expect(c.branches[0].skills).toEqual(['x', 'y'])
    // Los libros que aún no existen no cuentan para el total.
    expect(c.branches[1]).toMatchObject({ booksDone: 0, booksTotal: 1, stars: 0 })
    expect(c.streak).toBe(2)
  })
})

describe('juegos', () => {
  it('da experiencia por lecciones, aciertos y victorias según dificultad', () => {
    expect(
      gameXp([
        { kind: 'lesson', result: 'done', difficulty: 0 },
        { kind: 'guess', result: 'done', difficulty: 0 },
        { kind: 'match', result: 'win', difficulty: 3 },
        { kind: 'match', result: 'loss', difficulty: 4 },
      ]),
    ).toBe(100 + 40 + 90)
  })
})
