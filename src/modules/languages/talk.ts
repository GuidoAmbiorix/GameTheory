import type { Phrase } from './course'

// «Hablar»: una clase con un profesor escrito de antemano. No usa IA ni servidor: compara lo que dijiste con las respuestas que valen.

export interface Answer extends Phrase {
  /** Otras formas que también valen. */
  also?: string[]
  /** Lista de piezas que pueden llenar el hueco {}. */
  pool?: string
  /** Vale con cualquier palabra en el hueco: nombres propios. */
  open?: boolean
  /** El hueco es la misma pieza que salió en la pregunta: hay que decir esa. */
  same?: boolean
  /** Dónde se recuerda la pieza que dijiste. */
  keep?: 'gusto' | 'pais' | 'trabajo'
  /** Lo que contesta el profesor: se elige una. {} es la pieza que dijiste. */
  reply?: Phrase[]
  go?: string
}
export interface Turn {
  /** Lo que ocurre, en español. */
  scene?: string
  /** Varias situaciones para la misma frase: se elige una. */
  scenes?: string[]
  /** Formas de decirlo: se elige una. */
  say?: Phrase[]
  /** De dónde sale el hueco {} de lo que dice el profesor. */
  pool?: string
  answers?: Answer[]
  go?: string
}
export interface Talk {
  id: string
  title: string
  intro: string
  start: string
  turns: Record<string, Turn>
}
export interface TalkLevel {
  level: number
  title: string
  pools: Record<string, Phrase[]>
  talks: Talk[]
  /** Preguntas sueltas sobre ti. */
  questions: Turn[]
}
/** Clase desde cero: frases nuevas, preguntas para usarlas y charlas cortas. */
export interface TalkClass {
  id: string
  title: string
  intro: string
  teach: Answer[]
  turns: Turn[]
  talks: Talk[]
}
export interface BaseCourse {
  pools: Record<string, Phrase[]>
  classes: TalkClass[]
}
export interface Teacher {
  name: string
  /** Lectura de las palabras que el teléfono escribe con caracteres. */
  yomi: Record<string, string>
  /** Se perdona si faltan. */
  optional: string[]
  /** Por qué hace falta cada pieza corta. */
  why: Record<string, string>
  hello: { from: number; to: number; t: Phrase }[]
  remember: Turn
  /** Una vez por clase no te oye bien y te toca repetir. */
  pardon: Phrase[]
  bye: Turn
  praise: Phrase[]
  /** Lo que puedes preguntarle tú en cualquier momento. */
  asks: { has: string[]; do?: 'repeat' | 'slow' | 'help'; reply?: Phrase }[]
}
export interface Memory {
  classes: number
  last?: string
  gusto?: Phrase
  pais?: Phrase
  trabajo?: Phrase
  /** Frases que no salieron: la próxima clase empieza por ellas. */
  fails: Answer[]
  /** Charlas hechas, de la más vieja a la más nueva. */
  recent: string[]
  /** Clases desde cero terminadas. */
  done?: string[]
}
export const EMPTY_MEMORY: Memory = { classes: 0, fails: [], recent: [] }

type Rand = () => number
/** Pone algo en cada hueco {}. */
export const put = (text: string, x: string) => text.split('{}').join(x)
export const pick = <T>(list: readonly T[], rand: Rand = Math.random): T => list[Math.floor(rand() * list.length)]

const DIGIT = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう']
const HUNDRED = ['', 'ひゃく', 'にひゃく', 'さんびゃく', 'よんひゃく', 'ごひゃく', 'ろっぴゃく', 'ななひゃく', 'はっぴゃく', 'きゅうひゃく']
const THOUSAND = ['', 'せん', 'にせん', 'さんぜん', 'よんせん', 'ごせん', 'ろくせん', 'ななせん', 'はっせん', 'きゅうせん']
/** Un número leído en japonés, hasta 99 999. */
export function readNumber(n: number): string {
  if (n === 0) return 'ぜろ'
  const ten = Math.floor((n % 100) / 10)
  return (n >= 10000 ? `${readNumber(Math.floor(n / 10000))}まん` : '') + THOUSAND[Math.floor((n % 10000) / 1000)] + HUNDRED[Math.floor((n % 1000) / 100)] + (ten ? `${ten > 1 ? DIGIT[ten] : ''}じゅう` : '') + DIGIT[n % 10]
}
const KANJI_DIGIT = '〇一二三四五六七八九'
const kanjiNumber = (s: string) => {
  let total = 0
  let part = 0
  let d = 0
  for (const c of s) {
    const unit = { 十: 10, 百: 100, 千: 1000 }[c]
    if (c === '万') { total += (part + d || 1) * 10000; part = d = 0 }
    else if (unit) { part += (d || 1) * unit; d = 0 }
    else d = KANJI_DIGIT.indexOf(c)
  }
  return total + part + d
}
/** El teléfono escribe «3時半» o «五百円»: se pasa a como suena, con sus lecturas especiales. */
function readCounters(text: string): string {
  return text
    .replace(/(\d)[,，](?=\d{3})/g, '$1')
    .replace(/(\d{1,2}):(00|30)/g, (_, h, m) => `${h}時${m === '30' ? '半' : ''}`)
    .replace(/[〇一二三四五六七八九十百千万]+(?=[時円歳才])/g, (k) => String(kanjiNumber(k)))
    .replace(/(\d+)\s*(時半|時|円|歳|才|さい)?/g, (_, d: string, unit = '') => {
      const n = Number(d)
      if (n > 99999) return d
      const s = readNumber(n)
      if (unit.startsWith('時')) return s.replace(/よん$/, 'よ').replace(/なな$/, 'しち').replace(/きゅう$/, 'く') + (unit === '時半' ? 'じはん' : 'じ')
      if (unit === '円') return `${s.replace(/よん$/, 'よ')}えん`
      if (unit) return n === 20 ? 'はたち' : `${s.replace(/いち$/, 'いっ').replace(/はち$/, 'はっ').replace(/じゅう$/, 'じゅっ')}さい`
      return s
    })
}

/** Deja el texto en hiragana seguido, sin signos: así «寿司が好きです» y «すし が すき です» son iguales. */
export function sound(text: string, yomi: Record<string, string>): string {
  let s = readCounters(text.normalize('NFKC').toLowerCase())
  for (const k of Object.keys(yomi).sort((a, b) => b.length - a.length)) s = s.split(k).join(yomi[k])
  return s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/[^\p{L}\p{N}ー]/gu, '')
}

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]
}
export const likeness = (a: string, b: string) => (a.length || b.length ? 1 - distance(a, b) / Math.max(a.length, b.length) : 1)

export const fillSlot = <T extends Phrase>(p: T, x?: Phrase): T => (x ? { ...p, t: put(p.t, x.t), r: (p.r && put(p.r, x.r ?? '')), es: put(p.es, x.es) } : p)

export interface Verdict {
  kind: 'bien' | 'casi' | 'no'
  answer?: Answer
  slot?: Phrase
  /** Palabras que faltaron, tal como se escriben. */
  missing: string[]
  heard: string
}

/** Compara lo que oyó el teléfono (varias versiones) con las respuestas que valen en este turno. */
export function judge(heard: string[], answers: readonly Answer[], pools: Record<string, Phrase[]>, teacher: Pick<Teacher, 'yomi' | 'optional'>): Verdict {
  const no: Verdict = { kind: 'no', missing: [], heard: heard[0] ?? '' }
  let best = no
  let score = 0
  const optional = new Set(teacher.optional.map((w) => sound(w, teacher.yomi)))
  for (const raw of heard) {
    const said = sound(raw, teacher.yomi)
    if (!said) continue
    for (const answer of answers) {
      const slots: (Phrase | undefined)[] = answer.pool ? pools[answer.pool] : [undefined]
      for (const slot of slots) for (const [n, form] of [answer.t, ...(answer.also ?? [])].entries()) {
        const text = slot ? put(form, slot.t) : form
        const words = text.split(/\s+/).map((w) => ({ w: w.replace(/[。、！？…]/g, ''), s: sound(w, teacher.yomi) })).filter((x) => x.s && !optional.has(x.s))
        if (answer.open) {
          // Un nombre propio: vale cualquiera, si no se olvida del final.
          const lost = words.filter((x) => !said.includes(x.s))
          const rest = words.reduce((s, x) => s.replace(x.s, ''), said)
          const points = rest ? (lost.length ? 0.5 : 500) : 0
          if (points > score) { best = { kind: lost.length ? 'casi' : 'bien', answer, missing: lost.map((x) => x.w), heard: raw }; score = points }
          continue
        }
        const missing = words.filter((x) => !said.includes(x.s))
        if (slot && missing.length) {
          // Dijiste algo que no está en la lista: vale igual, y el profesor lo repite tal como lo oyó.
          const frame = form.split('{}').join(' ').split(/\s+/).map((w) => sound(w, teacher.yomi)).filter((s) => s && !optional.has(s))
          const rest = frame.reduce((s, x) => s.replace(x, ''), said)
          if (frame.length && frame.every((s) => said.includes(s)) && rest.length > 1 && score < 600) {
            score = 600
            best = { kind: 'bien', answer, slot: { t: rest, r: '', es: `«${rest}»` }, missing: [], heard: raw }
          }
        }
        const whole = words.map((x) => x.s).join('')
        const near = likeness(said, sound(text, teacher.yomi)) >= 0.75 && missing.every((x) => x.s.length > 2)
        const got = whole.length - missing.reduce((k, x) => k + x.s.length, 0)
        // Una respuesta entera vale más que una a medias; entre iguales, la más larga.
        const kind = !missing.length || near ? 'bien' : got >= 2 && got / whole.length >= 0.5 && words.some((x) => said.includes(x.s) && x.s.length > 1 && x.s !== 'です') ? 'casi' : 'no'
        const points = kind === 'bien' ? 1000 + got * 10 - missing.length - n / 10 : kind === 'casi' ? (got / whole.length) * 100 : 0
        if (points > score) { score = points; best = { kind: kind as Verdict['kind'], answer, slot, missing: missing.map((x) => x.w).filter((w) => !slot || !slot.t.split(' ').includes(w)), heard: raw } }
      }
    }
  }
  return best
}

export function askOf(heard: string[], teacher: Teacher) {
  return teacher.asks.find((a) => heard.some((h) => a.has.some((x) => sound(h, teacher.yomi).includes(sound(x, teacher.yomi)))))
}

export interface Beat {
  part: 'Escucha y repite' | 'Dilo de memoria' | 'Contesta' | 'Conversa' | 'Otra vez' | 'Saludo' | 'Calentamiento' | 'Charla' | 'Sobre ti' | 'Despedida'
  turn: Turn
  /** Charla a la que pertenece: sigue su propio camino. */
  talk?: Talk
}

/** Frases tuyas que aparecen en una charla. */
export const answersOf = (t: Talk): Answer[] => Object.values(t.turns).flatMap((x) => x.answers ?? []).filter((a) => !a.open)

/** Fija la pieza de este turno: la que dice el profesor, la situación y la que hay que contestar. */
export function dealTurn(t: Turn, pools: Record<string, Phrase[]>, rand: Rand = Math.random): Turn {
  const slot = t.pool ? pick(pools[t.pool], rand) : undefined
  const scene = t.scenes ? pick(t.scenes, rand) : t.scene
  return {
    ...t,
    scene: scene && slot ? put(scene, slot.es) : scene,
    say: t.say && [fillSlot(pick(t.say, rand), slot)],
    answers: t.answers?.map((a) => (a.same && slot ? { ...fillSlot(a, slot), same: undefined, also: a.also?.map((x) => put(x, slot.t)), reply: a.reply?.map((p) => fillSlot(p, slot)) } : a)),
  }
}

function shuffled<T>(list: readonly T[], rand: Rand): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]] }
  return out
}

/** Clase desde cero: oyes y repites lo nuevo, lo dices de memoria, contestas y conversas mezclando lo anterior. */
export function planBasic(base: BaseCourse, id: string, memory: Memory, rand: Rand = Math.random): Beat[] {
  const n = base.classes.findIndex((c) => c.id === id)
  const c = base.classes[n]
  const before = base.classes.slice(0, n).flatMap((x) => x.turns)
  const fails = memory.fails.slice(0, 2).map(drill)
  const turns = shuffled(c.turns, rand)
  return [
    ...fails,
    ...c.teach.map((p): Beat => ({ part: 'Escucha y repite', turn: { say: [p], answers: [p] } })),
    ...shuffled(c.teach, rand).map((p): Beat => ({ ...drill(p), part: 'Dilo de memoria' })),
    ...[...turns, ...shuffled(c.turns, rand).slice(0, Math.max(0, 12 - turns.length))].map((turn): Beat => ({ part: 'Contesta', turn })),
    ...c.talks.map((talk): Beat => ({ part: 'Conversa', turn: talk.turns[talk.start], talk })),
    ...shuffled(before, rand).slice(0, 5).map((turn): Beat => ({ part: 'Conversa', turn })),
  ]
}

/** Lo que se pregunta en un turno: las charlas llevan copias de los turnos sueltos. */
export const askedIn = (t: Turn) => JSON.stringify([t.scene, t.scenes, t.say])

/** Charla sin fin con las clases elegidas: antes de repetir una pregunta salen todas las demás. */
export function* endless(base: BaseCourse, ids: string[], rand: Rand = Math.random): Generator<Beat> {
  const classes = base.classes.filter((c) => ids.includes(c.id))
  const bags = new Map<string, Turn[]>()
  let order: TalkClass[] = []
  let talks: Talk[] = []
  let last = ''
  for (;;) {
    if (!order.length) order = shuffled(classes, rand)
    const c = order.pop()!
    // Un rato sobre el mismo tema, para que parezca una conversación y no un examen.
    for (let i = 0; i < 3; i++) {
      let bag = bags.get(c.id)
      // Los turnos con muchas piezas o situaciones salen más, porque cambian cada vez.
      if (!bag?.length) bags.set(c.id, (bag = shuffled(c.turns.flatMap((t) => (t.pool ? [t, t] : [t])), rand)))
      let turn = bag.pop()!
      if (askedIn(turn) === last && bag.length) { bag.unshift(turn); turn = bag.pop()! }
      // Si al barajar quedaron juntas las dos copias, no se repite: se pasa al tema siguiente.
      if (askedIn(turn) === last) continue
      last = askedIn(turn)
      yield { part: 'Conversa', turn }
    }
    if (rand() < 0.4) {
      if (!talks.length) talks = shuffled(classes.flatMap((x) => x.talks), rand)
      const talk = talks.pop()
      if (talk && askedIn(talk.turns[talk.start]) !== last) {
        const all = Object.values(talk.turns)
        last = askedIn(all[all.length - 1])
        yield { part: 'Conversa', turn: talk.turns[talk.start], talk }
      }
    }
  }
}

/** Una frase suelta para decirla sin que nadie la pregunte. */
export const drill = (a: Answer): Beat => ({ part: 'Calentamiento', turn: { scene: `¿Cómo dices «${a.es.replace(/\.$/, '')}»?`, answers: [{ t: a.t, r: a.r, es: a.es, also: a.also }] } })

/** Prepara la clase de hoy con lo que el profesor recuerda de ti. */
export function planClass(level: TalkLevel, teacher: Teacher, memory: Memory, now = new Date(), rand: Rand = Math.random, talkId?: string): { beats: Beat[]; talk: Talk } {
  const h = now.getHours()
  const hello = (teacher.hello.find((x) => h >= x.from && h < x.to) ?? teacher.hello[teacher.hello.length - 1]).t
  // La charla que hace más tiempo que no sale.
  const talk = level.talks.find((t) => t.id === talkId) ?? [...level.talks].sort((a, b) => memory.recent.lastIndexOf(a.id) - memory.recent.lastIndexOf(b.id))[0]
  const fresh = answersOf(talk).filter((a) => sound(a.t, teacher.yomi).length > 4).map((a) => {
    const slot = a.pool ? ((a.keep && memory[a.keep]) || pick(level.pools[a.pool], rand)) : undefined
    return { ...fillSlot(a, slot), also: a.also?.map((x) => (slot ? put(x, slot.t) : x)) }
  })
  const warm = [...new Map([...memory.fails, ...fresh.sort(() => rand() - 0.5)].map((a) => [a.t, a])).values()].slice(0, 3)
  const like = memory.gusto
  const asked = new Set<Turn>()
  while (asked.size < Math.min(2, level.questions.length)) asked.add(pick(level.questions, rand))
  return {
    talk,
    beats: [
      { part: 'Saludo', turn: { say: [hello], answers: [hello] } },
      ...(like ? [{ part: 'Saludo' as const, turn: { ...teacher.remember, scene: (teacher.remember.scene && put(teacher.remember.scene, like.es)), say: teacher.remember.say?.map((p) => fillSlot(p, like)) } }] : []),
      ...warm.map(drill),
      { part: 'Charla', turn: talk.turns[talk.start], talk },
      ...[...asked].map((turn) => ({ part: 'Sobre ti' as const, turn })),
      { part: 'Despedida', turn: teacher.bye },
    ],
  }
}

export interface Tally { answer: Answer; first: boolean }

/** Lo que el profesor recordará: tus datos, lo que falló y la charla de hoy. */
export function remember(m: Memory, tally: Tally[], facts: Partial<Pick<Memory, 'gusto' | 'pais' | 'trabajo'>>, talk: string, day: string, done?: string): Memory {
  const good = new Set(tally.filter((x) => x.first).map((x) => x.answer.t))
  const bad = tally.filter((x) => !x.first && !x.answer.open).map(({ answer: { t, r, es, also } }) => ({ t, r, es, ...(also ? { also } : {}) }))
  const fails = [...new Map([...bad, ...m.fails.filter((a) => !good.has(a.t))].map((a) => [a.t, a])).values()].slice(0, 12)
  return { ...m, ...facts, classes: m.classes + 1, last: day, fails, recent: talk ? [...m.recent.filter((x) => x !== talk), talk] : m.recent, done: done ? [...new Set([...(m.done ?? []), done])] : m.done }
}

export const baseLevel = (b: BaseCourse): TalkLevel => ({ level: 0, title: '', pools: b.pools, talks: b.classes.flatMap((c) => c.talks), questions: b.classes.flatMap((c) => c.turns) })

export function validateTalks(l: TalkLevel): string[] {
  const out: string[] = []
  const phrase = (p: Phrase, at: string) => { for (const k of ['t', 'r', 'es'] as const) if (!p[k]?.trim()) out.push(`${at}: falta ${k}`) }
  const turn = (t: Turn, at: string, talk?: Talk) => {
    if (!t.say?.length && !t.scene && !t.scenes?.length) out.push(`${at}: no dice nada`)
    t.say?.forEach((p) => { phrase(p, at); if (p.t.includes('{}') && !t.pool) out.push(`${at}: hueco sin lista`) })
    if (t.pool && !l.pools[t.pool]) out.push(`${at}: lista desconocida «${t.pool}»`)
    for (const a of t.answers ?? []) {
      phrase(a, at)
      if (a.t.includes('{}') !== (!!a.pool || !!a.open || !!a.same)) out.push(`${at}: «${a.t}» no cuadra con su hueco`)
      if (a.same && !t.pool) out.push(`${at}: pide repetir una pieza que no hay`)
      if (a.pool && !l.pools[a.pool]) out.push(`${at}: lista desconocida «${a.pool}»`)
      a.reply?.forEach((p) => { phrase(p, at); if (p.t.includes('{}') && !a.pool && !a.same) out.push(`${at}: la respuesta usa un hueco que no existe`) })
      if (a.go && !talk?.turns[a.go]) out.push(`${at}: camino roto «${a.go}»`)
    }
    if (t.go && !talk?.turns[t.go]) out.push(`${at}: camino roto «${t.go}»`)
  }
  for (const [k, list] of Object.entries(l.pools)) list.forEach((p) => phrase(p, `lista ${k}`))
  for (const t of l.talks) {
    if (!t.turns[t.start]) out.push(`${t.id}: no tiene comienzo`)
    for (const [k, x] of Object.entries(t.turns)) turn(x, `${t.id}/${k}`, t)
    const seen = new Set<string>()
    const walk = (k?: string) => { if (!k || seen.has(k) || !t.turns[k]) return; seen.add(k); walk(t.turns[k].go); t.turns[k].answers?.forEach((a) => walk(a.go)) }
    walk(t.start)
    for (const k of Object.keys(t.turns)) if (!seen.has(k)) out.push(`${t.id}/${k}: nadie llega aquí`)
  }
  l.questions.forEach((q, i) => turn(q, `pregunta ${i + 1}`))
  return out
}
