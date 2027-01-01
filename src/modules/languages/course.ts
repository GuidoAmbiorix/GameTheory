import type { Chapter } from './comic'
import type { NovelIndex } from './novel'

// Un idioma se aprende hablando (src/content/hablar/<id>) y leyendo su manhwa (docs/manga). Aquí va lo que comparten.

export interface Phrase {
  t: string
  /** Pronunciación en letras latinas. */
  r?: string
  es: string
}
export interface Letter {
  t: string
  r: string
  /** Imagen para recordarla, o su significado. */
  hint: string
}
export interface Course {
  id: string
  name: string
  native: string
  /** Código de voz del navegador, por ejemplo ja-JP. */
  voice: string
  intro: string
  letters: { title: string; items: Letter[] }[]
  /** Frases para «¿Cómo se dice…?». */
  phrases: Phrase[]
  /** Clases de Hablar. Se añaden al cargar el curso. */
  classes?: { id: string; title: string }[]
  /** Novela ligera del idioma, si tiene. Se añade al cargar el curso. */
  novel?: NovelIndex
  /** Manhwa del idioma, si tiene. Se añade al cargar el curso. */
  comic?: { id: string; title: string; chapters: Chapter[] }
}

export function validateCourse(c: Course): string[] {
  const out: string[] = []
  const text = (v: unknown, where: string) => {
    if (typeof v !== 'string' || !v.trim()) out.push(`${where}: falta texto`)
  }
  for (const k of ['id', 'name', 'native', 'voice', 'intro'] as const) text(c[k], k)
  c.phrases.forEach((p, i) => {
    text(p.t, `frase ${i + 1}`)
    text(p.es, `frase ${i + 1} en español`)
  })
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
