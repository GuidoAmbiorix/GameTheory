import type { Course, Phrase } from './course'

// Manhwa para aprender a leer. El guion es texto (docs/manga/*.txt); los dibujos van aparte y sin letras.
// @ id | idioma | título | arco (un archivo por arco)     # número | título | letras (que se trazan + que salen por regla)     W | palabra | pronunciación | significado
// V | dibujo | escena   (dibujo «-»: viñeta en negro; «mina@50,30,2»: detalle del mismo dibujo, centro x,y en % y aumento;
//   «1:mina»: dibujo del capítulo 1)
// N | narración     G | quién | texto | pronunciación | español
// T | letras   se trazan ahí mismo     R | palabra | suena | significa | otro sonido | otro sonido   hay que leerla para seguir
// D | opción | pronunciación | español | qué pasa | (lo mismo para la segunda)

export interface Choice extends Phrase {
  then: string
}
export interface Panel {
  n: number
  art: string
  /** Detalle del dibujo: centro en % y aumento. */
  crop?: { x: number; y: number; zoom: number }
  /** Qué se ve: descripción para quien no ve el dibujo. */
  scene: string
  notes: string[]
  lines: (Phrase & { who: string })[]
  /** Letras que aparecen en la historia y se trazan. */
  trace?: string[]
  /** Palabra que hay que leer: r es cómo suena; others, los sonidos falsos. */
  read?: Phrase & { others: string[] }
  choice?: Choice[]
}
/** La historia se detiene aquí hasta que actúas. */
export const isGate = (p: Panel) => !!(p.trace || p.read || p.choice)
export interface Chapter {
  id: string
  n: number
  title: string
  arc: string
  /** Todas las letras nuevas; las de rule salen por regla, sin trazarlas (が enseña ぎぐげご). */
  letters: string[]
  rule: string[]
  words: Phrase[]
  panels: Panel[]
}
export interface Comic {
  id: string
  lang: string
  title: string
  chapters: Chapter[]
}

const KANA = /[\u3041-\u30ff]/
const SMALL = 'ゃゅょャュョァィゥェォ'
/** Signos sin sonido propio: el curso no los trae como letras. */
export const SIGNS = [
  { t: 'っ', r: '(pausa)', hint: 'Una つ pequeña: corta el sonido un instante y dobla lo que sigue' },
  { t: 'ッ', r: '(pausa)', hint: 'Una ツ pequeña: corta el sonido un instante y dobla lo que sigue' },
  { t: 'ー', r: '(alarga)', hint: 'Una raya: la vocal anterior dura el doble' },
]
/** «いしこ» son tres letras; «しゃ ちゃ», dos; en kanji, cada palabra es una. */
const lettersOf = (t = '') => t.trim().split(/\s+/).filter(Boolean).flatMap((x) => ([...x].every((k) => KANA.test(k)) ? units(x) : [x]))
/** Junta cada letra con su pequeña: きゃ es un solo golpe. */
export const units = (word: string) => [...word].reduce<string[]>((a, k) => (SMALL.includes(k) && a.length ? [...a.slice(0, -1), a[a.length - 1] + k] : [...a, k]), [])

export function parseComic(text: string): Comic {
  const comic = { chapters: [] } as unknown as Comic
  let arc = ''
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return
    const [k, ...c] = line.replace(/^([@#]) /, '$1 | ').split('|').map((x) => x.trim())
    const ch = comic.chapters[comic.chapters.length - 1]
    const p = ch?.panels[ch.panels.length - 1]
    if (k === '@') {
      Object.assign(comic, { id: c[0], lang: c[1], title: c[2] })
      arc = c[3] ?? ''
    }
    else if (k === '#') comic.chapters.push({ id: `${comic.id}-${c[0]}`, n: Number(c[0]), title: c[1], arc, letters: lettersOf(c[2].replace('+', ' ')), rule: lettersOf(c[2].split('+')[1]), words: [], panels: [] })
    else if (k === 'W' && ch) ch.words.push({ t: c[0], r: c[1], es: c[2] })
    else if (k === 'V' && ch && c.length === 2) {
      const [art, at] = c[0].split('@')
      const [x, y, zoom] = (at ?? '').split(',').map(Number)
      ch.panels.push({ n: ch.panels.length + 1, art, ...(at ? { crop: { x, y, zoom } } : {}), scene: c[1], notes: [], lines: [] })
    } else if (k === 'T' && p) p.trace = lettersOf(c[0])
    else if (k === 'R' && p && c.length === 5) p.read = { t: c[0], r: c[1], es: c[2], others: c.slice(3) }
    else if (k === 'N' && p) p.notes.push(c[0])
    else if (k === 'G' && p && c.length === 4) p.lines.push({ who: c[0], t: c[1], r: c[2], es: c[3] })
    else if (k === 'D' && p && c.length === 8) p.choice = [0, 4].map((o) => ({ t: c[o], r: c[o + 1], es: c[o + 2], then: c[o + 3] }))
    else throw new Error(`Manhwa, línea ${i + 1} sin formato: ${line}`)
  })
  return comic
}

/** Une los arcos de una misma serie, en orden. */
export const joinComics = (list: Comic[]): Comic[] =>
  [...new Set(list.map((c) => c.id))].map((id) => {
    const parts = list.filter((c) => c.id === id)
    return { ...parts[0], chapters: parts.flatMap((c) => c.chapters).sort((a, b) => a.n - b.n) }
  })

const LETTER = /[\p{L}\p{M}]/u
/** Parte un texto en palabras y signos, sin perder nada. */
export const tokens = (t: string) => (t.match(/[\p{L}\p{M}]+|[^\p{L}\p{M}]+/gu) ?? []).map((x) => ({ t: x, word: LETTER.test(x) }))

/** Una palabra del texto y su significado. «だれですか» se explica como だれ + です + か. */
export function lookup(word: string, words: Phrase[]): Phrase[] {
  const whole = words.find((w) => w.t === word)
  if (whole) return [whole]
  for (const head of words.filter((w) => word.startsWith(w.t)).sort((a, b) => b.t.length - a.t.length)) {
    const rest = lookup(word.slice(head.t.length), words)
    if (rest.length) return [head, ...rest]
  }
  return []
}

const PARTICLES: Record<string, string> = { は: 'wa', へ: 'e', を: 'o' }
const HAN = /\p{Script=Han}/u
/** Una palabra partida en trozos con su sonido. El kanji se lee por palabra entera; は, へ y を suenan «wa», «e» y «o» cuando son partícula. */
export function rubies(word: string, sounds: Map<string, string>, words: Phrase[]): { t: string; r: string }[] {
  const pieces = lookup(word, words)
  if (HAN.test(word) && pieces.length) return pieces.flatMap((w) => (HAN.test(w.t) ? [{ t: w.t, r: w.r ?? '' }] : pieces.length > 1 && PARTICLES[w.t] ? [{ t: w.t, r: PARTICLES[w.t] }] : rubies(w.t, sounds, [])))
  const us = units(word)
  const first = (u?: string) => (sounds.get(u ?? '') ?? '')[0] ?? ''
  return us.map((t, i) => {
    if (t === 'っ' || t === 'ッ') return { t, r: first(us[i + 1]) }
    if (t === 'ー') return { t, r: (sounds.get(us[i - 1]) ?? '').slice(-1) }
    const end = i > 0 && i === us.length - 1 && PARTICLES[t]
    // Una partícula suelta, como la que sigue a unas comillas, también suena como partícula.
    if (us.length === 1 && PARTICLES[t] && pieces[0]?.r === PARTICLES[t]) return { t, r: PARTICLES[t] }
    const own = pieces.length === 1 && pieces[0].r && !pieces[0].r.endsWith(end || '')
    return { t, r: (end && !own && end) || (sounds.get(t) ?? '') }
  })
}

/** Veces que ya salió cada palabra antes de esta viñeta: la ayuda acompaña las primeras y luego se va. */
export function seenBefore(panels: Panel[]): Map<string, number>[] {
  const count = new Map<string, number>()
  return panels.map((p) => {
    const now = new Map(count)
    for (const l of p.lines) for (const x of tokens(l.t)) if (x.word) count.set(x.t, (count.get(x.t) ?? 0) + 1)
    return now
  })
}

export function validateComic(c: Comic, course: Course): string[] {
  const out: string[] = []
  const sounds = new Set([...SIGNS, ...course.letters.flatMap((d) => d.items)].map((x) => x.t))
  const taught = new Set<string>()
  const known = new Set<string>()
  const words: Phrase[] = []
  for (const ch of c.chapters) {
    const at = `capítulo ${ch.n}`
    for (const x of ch.letters) {
      if (taught.has(x)) out.push(`${at}: la letra ${x} ya se enseñó`)
      if (!sounds.has(x)) out.push(`${at}: la letra ${x} no está en el curso`)
      taught.add(x)
      for (const k of x) known.add(k)
    }
    const old = new Set([...known].filter((k) => !ch.letters.some((x) => x.includes(k)) || c.chapters.some((o) => o.n < ch.n && o.letters.some((x) => x.includes(k)))))
    const byHand = ch.letters.filter((x) => !ch.rule.includes(x))
    // Si una palabra se vuelve a explicar, vale la explicación más reciente.
    words.unshift(...ch.words)
    const all = ch.panels.flatMap((p) => [...p.lines, ...(p.choice ?? [])]).map((p) => p.t)
    for (const t of [...all, ...ch.words.map((w) => w.t)]) for (const x of t) if (LETTER.test(x) && !known.has(x)) out.push(`${at}: «${t}» usa ${x}, que aún no se enseña`)
    for (const w of ch.words) {
      const times = all.flatMap((t) => tokens(t)).filter((x) => x.word && (x.t === w.t || lookup(x.t, words).some((y) => y.t === w.t))).length
      if (times < 3 && !/nombre$/.test(w.es)) out.push(`${at}: ${w.t} sale ${times} veces y hacen falta 3`)
    }
    for (const t of all) for (const x of tokens(t)) if (x.word && x.t.length > 1 && !lookup(x.t, words).length) out.push(`${at}: falta el significado de ${x.t}`)
    const traced = ch.panels.flatMap((p) => p.trace ?? [])
    if ([...traced].sort().join() !== [...byHand].sort().join()) out.push(`${at}: cada letra nueva se traza una vez`)
    ch.panels.forEach((p, i) => {
      const [from, name] = p.art.includes(':') ? p.art.split(':') : []
      if (from && !c.chapters.find((x) => x.n === Number(from) && x.n < ch.n)?.panels.some((x) => x.art === name)) out.push(`${at}, viñeta ${p.n}: no existe el dibujo ${p.art}`)
      if (Number(!!p.trace) + Number(!!p.read) + Number(!!p.choice) > 1) out.push(`${at}, viñeta ${p.n}: una sola pausa por viñeta`)
      if (!p.read) return
      const drawn = ch.panels.slice(0, i).flatMap((x) => x.trace ?? [])
      // Lo que sale por regla se puede leer en cuanto se han trazado todas las del capítulo.
      const before = new Set([...old, ...[...drawn, ...(drawn.length === byHand.length ? ch.rule : [])].join('')])
      if ([...p.read.t].some((x) => !before.has(x))) out.push(`${at}, viñeta ${p.n}: pide leer ${p.read.t} antes de trazar sus letras`)
      if (new Set([p.read.r, ...p.read.others]).size !== 3) out.push(`${at}, viñeta ${p.n}: hacen falta tres sonidos distintos`)
    })
    const asked = ch.panels.map((p) => p.read?.t ?? '').join(' ')
    for (const x of byHand) if (!asked.includes(x)) out.push(`${at}: nunca se comprueba la letra ${x}`)
    if (ch.panels.filter((p) => p.choice).length !== 1) out.push(`${at}: necesita una decisión`)
  }
  return out
}
