import { rubies, units } from './comic'
import type { Course, Phrase } from './course'

// Novela ligera para aprender a leer: docs/novela/<idioma>/NN.txt, con sus palabras nuevas en palabras-NN.txt y sus kanji en kanji-NN.txt.
// Cada palabra japonesa va separada por un espacio y está en el diccionario. Después de tocar algo: npx tsx tools/novela.ts
// @ id | mundo     # número | novela | escena     ## capítulo     *** cambio de escena     Lo demás es narración; {palabra} va en japonés.
// > quién | texto | español     ! texto | español | qué pasa al decirlo (el hechizo)     ~ pausa de respiración
// = narración en japonés | español     + letrero, menú o carta | español
// Prueba de nivel: & quién | texto | español (se oye y no se ve hasta contestar)     ? pregunta | español | opción / *la buena / opción
// palabras-NN.txt: palabra | lectura en kana si lleva kanji, o pronunciación si no suena como se escribe | significado

/** Parte del examen: lo que se oye, lo que pregunta por un texto recién leído, o lengua suelta. */
export type Part = 'lengua' | 'lectura' | 'escucha'
export type Block =
  | { kind: 'text'; parts: { t: string; jp: boolean }[] }
  | { kind: 'line' | 'spell'; who: string; t: string; es: string; then?: string; look?: 'narra' | 'letrero' }
  | { kind: 'heard'; who: string; t: string; es: string }
  | { kind: 'ask'; t: string; es: string; options: string[]; right: number; part: Part }
  | { kind: 'breath'; t: string }
  | { kind: 'cut' }
export interface NovelChapter {
  id: string
  title: string
  novel: number
  n: number
  blocks: Block[]
}
export interface NovelBook {
  n: number
  title: string
  scene: string
  world: string
  chapters: NovelChapter[]
}
export interface Novel {
  books: NovelBook[]
  words: Map<string, Phrase>
  /** Verbos y adjetivos conjugados con su forma de diccionario: tools/lemas.py */
  bases: Record<string, string>
}
/** Lo justo para la portada del curso, sin bajar los textos. */
export interface NovelIndex {
  books: { n: number; title: string; scene: string; world: string; chapters: { id: string; title: string; novel: number }[] }[]
  kanji: { t: string; es: string; novel: number }[]
}
/** A partir de aquí el texto va seguido, como en un libro japonés. */
export const NO_SPACES_FROM = 36
/** Cada mundo es un nivel del JLPT. `pass`: nota total que pide el examen, en tanto por uno. N5 y N4 juntan lengua y lectura en una sola parte. */
export const LEVELS = [
  { name: 'N5', last: 35, pass: 80 / 180, joined: true },
  { name: 'N4', last: 45, pass: 90 / 180, joined: true },
  { name: 'N3', last: 65, pass: 95 / 180, joined: false },
  { name: 'N2', last: 83, pass: 90 / 180, joined: false },
  { name: 'N1', last: 111, pass: 100 / 180, joined: false },
]
export const levelOf = (n: number) => LEVELS.find((l) => n <= l.last) ?? LEVELS[LEVELS.length - 1]
/** Aciertos de una prueba, por partes. Aprobar pide la nota total y el mínimo de cada parte. */
export function grade(blocks: Block[], answers: Map<number, number>, level: { pass: number; joined: boolean }) {
  const sum = (title: string, points: number, floor: number, ...kinds: Part[]) => {
    const asks = blocks.flatMap((b, i) => (b.kind === 'ask' && kinds.includes(b.part) ? [{ i, right: b.right }] : []))
    const right = asks.filter((a) => answers.get(a.i) === a.right).length
    return { title, points, floor, total: asks.length, right, rate: asks.length ? right / asks.length : 0 }
  }
  const all = level.joined
    ? [sum('Lengua y lectura', 120, 38, 'lengua', 'lectura'), sum('Escucha', 60, 19, 'escucha')]
    : [sum('Lengua', 60, 19, 'lengua'), sum('Lectura', 60, 19, 'lectura'), sum('Escucha', 60, 19, 'escucha')]
  const parts = all.filter((p) => p.total)
  const score = parts.reduce((n, p) => n + p.rate * p.points, 0) / parts.reduce((n, p) => n + p.points, 0)
  return { parts, done: blocks.every((b, i) => b.kind !== 'ask' || answers.has(i)), passed: score >= level.pass && parts.every((p) => p.rate * p.points >= p.floor) }
}

const cells = (s: string) => s.split('|').map((x) => x.trim())
export const rowsOf = (s: string) => s.split(/\r?\n/).filter((l) => l.trim()).map(cells)
export function parseNovel(files: string[], words: string[], bases: Record<string, string> = {}): Novel {
  const books: NovelBook[] = []
  for (const text of files) {
    let world = ''
    text.split(/\r?\n/).forEach((line, i) => {
      if (!line.trim()) return
      const book = books[books.length - 1]
      const ch = book?.chapters[book.chapters.length - 1]
      const c = cells(line.replace(/^(##|[@#>!~=+&?]) /, ''))
      const bad = () => new Error(`Novela, línea ${i + 1} sin formato: ${line}`)
      if (line.startsWith('@ ')) world = c[1]
      else if (line.startsWith('# ')) {
        if (c.length !== 3) throw bad()
        books.push({ n: Number(c[0]), title: c[1], scene: c[2], world, chapters: [] })
      } else if (line.startsWith('## ')) {
        const n = book.chapters.length + 1
        book.chapters.push({ id: `novela-${book.n}-${n}`, title: c[0], novel: book.n, n, blocks: [] })
      } else if (!ch) throw bad()
      else if (line.startsWith('> ') || line.startsWith('! ')) {
        if (c.length !== 3) throw bad()
        ch.blocks.push(line[0] === '>' ? { kind: 'line', who: c[0], t: c[1], es: c[2] } : { kind: 'spell', who: 'Nagi', t: c[0], es: c[1], then: c[2] })
      } else if (line.startsWith('& ')) {
        if (c.length !== 3) throw bad()
        ch.blocks.push({ kind: 'heard', who: c[0], t: c[1], es: c[2] })
      } else if (line.startsWith('? ')) {
        const options = (c[2] ?? '').split(' / ').map((x) => x.trim())
        const right = options.findIndex((x) => x.startsWith('*'))
        if (c.length !== 3 || options.length < 3 || options.filter((x) => x.startsWith('*')).length !== 1) throw bad()
        const last = ch.blocks.filter((b) => b.kind !== 'ask').pop()
        ch.blocks.push({ kind: 'ask', t: c[0], es: c[1], options: options.map((x) => x.replace(/^\*/, '')), right, part: last?.kind === 'heard' ? 'escucha' : last?.kind === 'line' && last.look ? 'lectura' : 'lengua' })
      } else if (/^[=+] /.test(line)) {
        if (c.length !== 2) throw bad()
        ch.blocks.push({ kind: 'line', who: line[0] === '=' ? 'Narra' : 'Letrero', look: line[0] === '=' ? 'narra' : 'letrero', t: c[0], es: c[1] })
      } else if (line.startsWith('~ ')) ch.blocks.push({ kind: 'breath', t: line.slice(2) })
      else if (line.trim() === '***') ch.blocks.push({ kind: 'cut' })
      else ch.blocks.push({ kind: 'text', parts: line.split(/[{}]/).map((t, j) => ({ t, jp: j % 2 === 1 })).filter((p) => p.t) })
    })
  }
  return {
    bases,
    books: books.sort((a, b) => a.n - b.n),
    // Si una palabra vuelve a explicarse, manda la primera explicación.
    words: new Map(words.flatMap(rowsOf).reverse().map(([t, r, es]) => [t, { t, r, es }])),
  }
}
export const chaptersOf = (n: Novel) => n.books.flatMap((b) => b.chapters)

/** Parte un texto en palabras con los signos que las rodean. */
export const pieces = (text: string) =>
  text.trim().split(/\s+/).map((x) => {
    const m = x.match(/^([^\p{L}]*)(.*?)([^\p{L}]*)$/u)!
    return { before: m[1], word: m[2], after: m[3] }
  })
const wordsIn = (b: Block): string[] => {
  const texts = b.kind === 'text' ? b.parts.filter((p) => p.jp).map((p) => p.t) : 'es' in b ? [b.t] : []
  return texts.flatMap(pieces).map((p) => p.word).filter(Boolean)
}
export const HAN = /\p{Script=Han}/u
export const isName = (w?: Phrase) => !!w?.es.includes('(nombre')

/** Cuántas veces has leído algo y en cuántos capítulos. */
type Tally = Map<string, { times: number; chapters: number; last: string }>
const add = (m: Tally, k: string, ch: string) => {
  const x = m.get(k)
  m.set(k, x ? { times: x.times + 1, chapters: x.chapters + (x.last === ch ? 0 : 1), last: ch } : { times: 1, chapters: 1, last: ch })
}
export const WORD_TIMES = 5
export const LETTER_TIMES = 12
/** Lecturas entre todas las formas de un verbo para dar por sabida una que ya viste un par de veces. */
export const BASE_TIMES = 8
export interface Seen {
  words: Tally
  bases: Tally
  letters: Tally
  of: Record<string, string>
}
/** Lo que aprendiste leyendo. Lo que marcas a mano en el diccionario manda. */
export interface Marks {
  sure: string[]
  unsure: string[]
}
export const NO_MARKS: Marks = { sure: [], unsure: [] }

const count = (s: Seen, n: Novel, b: Block, ch: string) => {
  for (const w of wordsIn(b)) {
    add(s.words, w, ch)
    if (n.bases[w]) add(s.bases, n.bases[w], ch)
    for (const u of units(HAN.test(w) ? (n.words.get(w)?.r ?? '') : w)) add(s.letters, u, ch)
  }
}
export function seenIn(n: Novel, chapters: NovelChapter[]): Seen {
  const s: Seen = { words: new Map(), bases: new Map(), letters: new Map(), of: n.bases }
  for (const c of chapters) for (const b of c.blocks) count(s, n, b, c.id)
  return s
}
const enough = (x: { times: number; chapters: number } | undefined, times: number) => !!x && x.times >= times && x.chapters > 1
export const learnedWords = (s: Seen, m: Marks) => new Set([...[...s.words.keys()].filter((w) => (enough(s.words.get(w), WORD_TIMES) || (s.words.get(w)!.times > 1 && enough(s.bases.get(s.of[w]), BASE_TIMES))) && !m.unsure.includes(w)), ...m.sure])
export const learnedLetters = (s: Seen, before: Iterable<string> = []) => new Set([...before, ...[...s.letters.keys()].filter((l) => enough(s.letters.get(l), LETTER_TIMES))])

export interface Help {
  words: Set<string>
  letters: Set<string>
}
/** La ayuda que toca en cada párrafo: lo ya leído en otros capítulos y lo que va saliendo en este. */
export function helpAlong(n: Novel, read: NovelChapter[], ch: NovelChapter, m: Marks, letters: Iterable<string> = []): Help[] {
  const s = seenIn(n, read.filter((c) => c.id !== ch.id))
  const known = [...letters]
  return ch.blocks.map((b) => {
    const now = { words: learnedWords(s, m), letters: learnedLetters(s, known) }
    count(s, n, b, ch.id)
    return now
  })
}
/** Palabras de un texto que todavía necesitan español. */
export const pending = (n: Novel, text: string, known: Set<string>) =>
  [...new Set(pieces(text).map((p) => p.word))].map((w) => n.words.get(w)).filter((w): w is Phrase => !!w && !known.has(w.t) && !isName(w))

/** Una palabra con su sonido encima, letra por letra; el kanji, por palabra entera. */
export function furigana(n: Novel, word: string, sounds: Map<string, string>, letters: Set<string>, known: Set<string>): { t: string; r: string }[] {
  const entry = n.words.get(word)
  const latin = (t: string, r?: string) => rubies(t, sounds, r ? [{ t, r, es: '' }] : [])
  if (HAN.test(word)) {
    const kana = entry?.r ?? ''
    if (known.has(word)) return [{ t: word, r: '' }]
    return [{ t: word, r: units(kana).every((u) => letters.has(u)) ? kana : latin(kana).map((x) => x.r).join('') }]
  }
  return latin(word, entry?.r).map((x) => ({ t: x.t, r: letters.has(x.t) ? '' : x.r }))
}
export const romanOf = (n: Novel, word: string, sounds: Map<string, string>) => {
  const entry = n.words.get(word)
  const kana = HAN.test(word) ? (entry?.r ?? '') : word
  return rubies(kana, sounds, !HAN.test(word) && entry?.r ? [{ ...entry }] : []).map((x) => x.r).join('')
}

export function validateNovel(n: Novel, kanji: NovelIndex['kanji'], course: Course): string[] {
  const out: string[] = []
  const sounds = new Set([...'っッー', ...course.letters.flatMap((d) => d.items.map((x) => x.t))])
  const signs = new Set(kanji.map((k) => k.t))
  const used = new Set<string>()
  n.books.forEach((b, i) => {
    if (b.n !== i + 1) out.push(`la novela ${b.n} no va seguida`)
    for (const c of b.chapters) {
      if (c.blocks.filter((x) => x.kind === 'spell').length !== 1) out.push(`${c.id}: hace falta un hechizo`)
      for (const x of c.blocks) {
        if (x.kind === 'text' && /[{}>|=+]|[\p{Script=Han}\p{Script=Hiragana}]/u.test(x.parts.filter((p) => !p.jp).map((p) => p.t).join(''))) out.push(`${c.id}: japonés sin marcar en la narración`)
        for (const w of wordsIn(x)) {
          used.add(w)
          if (!n.words.has(w)) out.push(`${c.id}: falta ${w} en el diccionario`)
        }
      }
    }
  })
  for (const w of n.words.values()) {
    if (!w.es) out.push(`${w.t}: falta el significado`)
    if (!used.has(w.t)) out.push(`${w.t} está en el diccionario y nunca sale`)
    if (HAN.test(w.t) && !w.r) out.push(`${w.t}: falta la lectura`)
    for (const k of w.t) if (HAN.test(k) && !signs.has(k)) out.push(`falta ${k} en kanji.txt`)
    for (const u of units(HAN.test(w.t) ? (w.r ?? '') : w.t)) if (!sounds.has(u)) out.push(`${w.t}: la letra ${u} no está en el curso`)
  }
  return out
}
