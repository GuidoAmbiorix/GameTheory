import type { Chapter } from './comic'

// Curso de un idioma. El método es común: cada idioma solo aporta su contenido (src/content/idiomas/<id>.json).

export interface Phrase {
  t: string
  /** Pronunciación en letras latinas. */
  r?: string
  es: string
}
export const PLACES = ['calle', 'casa', 'cafe', 'tienda', 'restaurante', 'estacion', 'tren', 'aeropuerto', 'hotel', 'clinica', 'escuela'] as const
export type Place = (typeof PLACES)[number]

export interface Lesson {
  id: string
  /** Escena: diálogo en viñetas. Patrón: una frase con un hueco que se llena de muchas formas. Historia: lectura. */
  kind: 'escena' | 'patron' | 'historia'
  place: Place
  title: string
  /** Lo que sabrás hacer. */
  can: string
  lines: (Phrase & { who: string })[]
  words: Phrase[]
  frame?: Phrase
  slots: Phrase[]
  tip: string
  /** La primera opción es la correcta. */
  check: { q: string; options: { t: string; r?: string }[]; why: string }
}
export interface Letter {
  t: string
  r: string
  /** Imagen para recordarla, o su significado. */
  hint: string
}
export interface CourseLevel {
  title: string
  goal: string
  challenge: string
  lessons: Lesson[]
}
export interface Course {
  id: string
  name: string
  native: string
  /** Código de voz del navegador, por ejemplo ja-JP. */
  voice: string
  /** Minutos por lección, contando repasos y juegos. */
  minutes: number
  intro: string
  /** Moneda, para el juego de precios. */
  unit: string
  /** Juego del secreto: preguntas de sí o no, y qué cosas las cumplen. */
  secret: { questions: (Phrase & { id: string })[]; items: (Phrase & { icon: string; yes: string[] })[] }
  letters: { title: string; items: Letter[] }[]
  levels: CourseLevel[]
  /** Manhwa del idioma, si tiene. Se añade al cargar el curso. */
  comic?: { id: string; title: string; chapters: Chapter[] }
}

/** Llena el hueco del patrón con una pieza. */
export const fill = (frame: Phrase, slot: Phrase): Phrase => ({
  t: frame.t.replace('{}', slot.t),
  r: frame.r?.replace('{}', slot.r ?? ''),
  es: frame.es.replace('{}', slot.es).replace(/ a el /, ' al ').replace(/ de el /, ' del '),
})
const upper = (s: string) => s.replace(/^([¿¡]?)(\p{L})/u, (_, a: string, b: string) => a + b.toUpperCase())

/** Todas las frases de una lección, listas para oír y leer. */
export const phrasesOf = (l: Lesson): (Phrase & { who: string })[] =>
  l.frame ? l.slots.map((s) => ({ ...fill(l.frame!, s), who: 'Tú' })).map((p) => ({ ...p, r: p.r && upper(p.r), es: upper(p.es) })) : l.lines

export const lessonsOf = (c: Course) => c.levels.flatMap((l) => l.lessons)

export function validateCourse(c: Course): string[] {
  const out: string[] = []
  const text = (v: unknown, where: string) => {
    if (typeof v !== 'string' || !v.trim()) out.push(`${where}: falta texto`)
  }
  for (const k of ['id', 'name', 'native', 'voice', 'intro'] as const) text(c[k], k)
  if (!(c.minutes > 0)) out.push('minutes: debe ser mayor que cero')
  if (!c.levels.length) out.push('levels: el curso no tiene niveles')
  const ids = new Set<string>()
  for (const lv of c.levels) {
    for (const k of ['title', 'goal', 'challenge'] as const) text(lv[k], `nivel «${lv.title}» ${k}`)
    if (!lv.lessons.length) out.push(`nivel «${lv.title}»: sin lecciones`)
    for (const l of lv.lessons) {
      if (!/^[a-z0-9-]+$/.test(l.id)) out.push(`${l.id}: el id solo lleva minúsculas, números y guiones`)
      if (ids.has(l.id)) out.push(`${l.id}: id repetido`)
      ids.add(l.id)
      if (!PLACES.includes(l.place)) out.push(`${l.id}: lugar desconocido «${l.place}»`)
      for (const k of ['title', 'can', 'tip'] as const) text(l[k], `${l.id} ${k}`)
      if (l.kind === 'patron') {
        if (!l.frame || [l.frame.t, l.frame.es].some((s) => s.split('{}').length !== 2)) out.push(`${l.id}: el patrón necesita un hueco {} en el texto y en el español`)
        if (l.slots.length < 4) out.push(`${l.id}: el patrón necesita cuatro piezas o más`)
      } else if (l.kind === 'escena' || l.kind === 'historia') {
        if (l.lines.length < 3) out.push(`${l.id}: necesita tres viñetas o más`)
      } else out.push(`${l.id}: tipo desconocido`)
      ;[...l.lines, ...l.words, ...l.slots].forEach((p, i) => {
        text(p.t, `${l.id} frase ${i + 1}`)
        text(p.es, `${l.id} frase ${i + 1} en español`)
      })
      text(l.check.q, `${l.id} pregunta`)
      text(l.check.why, `${l.id} por qué`)
      if (l.check.options.length !== 3 || new Set(l.check.options.map((o) => o.t)).size !== 3) out.push(`${l.id}: hacen falta tres opciones distintas`)
      l.check.options.forEach((o) => text(o.t, `${l.id} opción`))
    }
  }
  const asks = new Set(c.secret.questions.map((q) => q.id))
  const traits = new Set<string>()
  for (const x of c.secret.items) {
    if (x.yes.some((y) => !asks.has(y))) out.push(`secreto ${x.es}: pregunta desconocida`)
    const k = [...x.yes].sort().join()
    if (traits.has(k)) out.push(`secreto ${x.es}: no se distingue de otra cosa`)
    traits.add(k)
  }
  const seen = new Set<string>()
  for (const d of c.letters)
    for (const x of d.items) {
      if (seen.has(x.t)) out.push(`letra ${x.t} repetida`)
      seen.add(x.t)
      text(x.r, `letra ${x.t}`)
      text(x.hint, `letra ${x.t} pista`)
    }
  return out
}
