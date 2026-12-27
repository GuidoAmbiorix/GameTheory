import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import basic from '@/content/hablar/japones/base.json'
import content from '@/content/hablar/japones/n01.json'
import prof from '@/content/hablar/japones/profesor.json'
import voz from '@/content/hablar/japones/voz.json'
import japones from '@/content/idiomas/japones.json'
import type { Course } from '@/modules/languages/course'
import { lookup } from '@/modules/languages/lookup'
import { answersOf, askedIn, askOf, baseLevel, dealTurn, EMPTY_MEMORY, endless, fillSlot, judge, planBasic, planClass, readNumber, remember, sound, validateTalks, type Answer, type BaseCourse, type Beat, type TalkLevel, type Teacher, type Turn } from '@/modules/languages/talk'

const level = content as unknown as TalkLevel
const teacher = prof as unknown as Teacher
const base = basic as unknown as BaseCourse
const baseTurns: Turn[] = base.classes.flatMap((c) => [...c.turns, ...c.talks.flatMap((t) => Object.values(t.turns)), ...c.teach.map((p) => ({ scene: 'x', answers: [p] }))])
const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
const turns: Turn[] = [...level.talks.flatMap((t) => Object.values(t.turns)), ...level.questions, teacher.remember, teacher.bye].filter((t) => t.answers)
const ask = (text: string | string[], answers: Answer[]) => judge([text].flat(), answers, level.pools, teacher)
const turnOf = (talk: string, key: string) => level.talks.find((t) => t.id === talk)!.turns[key].answers!

describe('clases de Hablar', () => {
  it('no tienen caminos rotos, huecos sueltos ni frases a medias', () => {
    expect(validateTalks(level)).toEqual([])
    expect(validateTalks({ ...level, talks: [], questions: [teacher.remember, teacher.bye].map((t) => ({ ...t, pool: 'gustos' })) })).toEqual([])
  })
  it('cada respuesta escrita se reconoce a sí misma, en todas sus formas', () => {
    for (const t of turns) for (const a of t.answers!.filter((x) => !x.open)) {
      for (const slot of a.pool ? level.pools[a.pool] : [undefined]) for (const form of [a.t, ...(a.also ?? [])]) {
        const v = ask(slot ? form.replaceAll('{}', slot.t) : form, t.answers!)
        expect(v.kind, form).toBe('bien')
        expect(v.answer?.t, form).toBe(a.t)
        if (slot) expect(v.slot?.t, form).toBe(slot.t)
      }
    }
  })
  it('entiende lo que escribe el teléfono con caracteres', () => {
    expect(sound('寿司が好きです。', teacher.yomi)).toBe(sound('すし が すき です', teacher.yomi))
    expect(ask('お名前は何ですか', turnOf('el-gato', 'c')).kind).toBe('bien')
    expect(ask('元気です', turnOf('saludo', 'a')).answer?.t).toBe('はい、げんき です。')
    expect(ask('疲れました', turnOf('saludo', 'a')).answer?.t).toBe('つかれました。')
    expect(ask('ドミニカ共和国です', turnOf('mucho-gusto', 'c')).slot?.es).toBe('República Dominicana')
    expect(ask('好きじゃないです', turnOf('gustos', 'b')).answer?.t).toBe('いいえ。')
    expect(ask(['ぜんぜん', '初めまして'], turnOf('mucho-gusto', 'a')).kind).toBe('bien')
  })
  it('corrige lo que falta y acepta lo que no estaba en la lista', () => {
    const like = turnOf('gustos', 'a')
    expect(ask('すし 好きです', like)).toMatchObject({ kind: 'casi', missing: ['が'] })
    expect(ask('ピザが好きです', like)).toMatchObject({ kind: 'bien', slot: { t: 'ぴざ' } })
    expect(ask('グイドです', turnOf('mucho-gusto', 'b')).kind).toBe('bien')
    expect(ask('グイド', turnOf('mucho-gusto', 'b'))).toMatchObject({ kind: 'casi', missing: ['です'] })
    expect(ask('電車はどこですか', like).kind).toBe('no')
    expect(ask('', like).kind).toBe('no')
  })
  it('atiende lo que le pides tú', () => {
    expect(askOf(['もう一度お願いします'], teacher)?.do).toBe('repeat')
    expect(askOf(['ゆっくりお願いします'], teacher)?.do).toBe('slow')
    expect(askOf(['分かりません'], teacher)?.do).toBe('help')
    expect(askOf(['コーヒー'], teacher)).toBeUndefined()
  })
  it('saluda según la hora, rota las charlas y termina despidiéndose', () => {
    const at = (h: number) => new Date(2026, 11, 28, h)
    expect(planClass(level, teacher, EMPTY_MEMORY, at(8), seeded(3)).beats[0].turn.say![0].t).toContain('おはよう')
    expect(planClass(level, teacher, EMPTY_MEMORY, at(14), seeded(3)).beats[0].turn.say![0].t).toContain('こんにちは')
    expect(planClass(level, teacher, EMPTY_MEMORY, at(22), seeded(3)).beats[0].turn.say![0].t).toContain('こんばんは')
    let m = EMPTY_MEMORY
    const seen: string[] = []
    for (let i = 0; i < level.talks.length; i++) {
      const p = planClass(level, teacher, m, at(9), seeded(i + 1))
      expect(p.beats[p.beats.length - 1].part).toBe('Despedida')
      expect(p.beats.flatMap((b) => [...(b.turn.say ?? []), ...(b.part === 'Calentamiento' ? b.turn.answers! : [])]).filter((x) => x.t.includes('{}') && b0(p, x))).toEqual([])
      seen.push(p.talk.id)
      m = remember(m, [], {}, p.talk.id, '2026-12-28')
    }
    expect(new Set(seen).size).toBe(level.talks.length)
  })
  it('recuerda tus gustos y vuelve sobre lo que falló hasta que salga', () => {
    const sushi = level.pools.gustos[2]
    const phrase = fillSlot({ t: '{} が すき です。', r: '{} ga suki desu.', es: 'Me gusta: {}.' } as Answer, sushi)
    const m = remember(EMPTY_MEMORY, [{ answer: phrase, first: false }], { gusto: sushi }, 'gustos', '2026-12-28')
    expect(m).toMatchObject({ classes: 1, gusto: { t: 'すし' }, recent: ['gustos'] })
    const p = planClass(level, teacher, m, new Date(2026, 11, 29, 9), seeded(5))
    expect(p.beats[1].turn.say![0].t).toBe('すし が すき です ね？')
    expect(p.beats.find((b) => b.part === 'Calentamiento')!.turn.answers![0].t).toBe('すし が すき です。')
    expect(remember(m, [{ answer: phrase, first: true }], {}, 'saludo', '2026-12-29').fails).toEqual([])
  })
  it('busca cómo se dice algo sin importar los acentos', () => {
    const c = japones as unknown as Course
    expect(lookup(c, 'cafe').some((p) => p.t.includes('コーヒー'))).toBe(true)
    expect(lookup(c, 'x')).toEqual([])
  })
  it('las clases desde cero no tienen huecos, caminos rotos ni nombres repetidos', () => {
    expect(validateTalks(baseLevel(base))).toEqual([])
    expect(new Set(base.classes.map((c) => c.id)).size).toBe(base.classes.length)
    for (const c of base.classes) for (const p of c.teach) for (const k of ['t', 'r', 'es'] as const) expect(p[k], c.id).toBeTruthy()
  })
  it('en lo básico cada respuesta se reconoce a sí misma con cualquier pieza', () => {
    const wrong: string[] = []
    for (const t of baseTurns) for (const slot of t.pool ? base.pools[t.pool] : [undefined]) {
      const one = dealTurn(t, { ...base.pools, ...(t.pool ? { [t.pool]: [slot!] } : {}) }, () => 0)
      for (const a of one.answers!.filter((x) => !x.open && !(x.pool && slot && slot !== base.pools[t.pool!][0]))) for (const piece of a.pool ? base.pools[a.pool] : [undefined]) for (const form of [a.t, ...(a.also ?? [])]) {
        const said = piece ? form.replace('{}', piece.t) : form
        const v = judge([said], one.answers!, base.pools, teacher)
        if (v.kind !== 'bien' || v.answer !== a || (piece && v.slot?.t !== piece.t)) wrong.push(`${said} → ${v.kind} ${v.answer?.t} ${v.slot?.t ?? ''}`)
      }
    }
    expect([...new Set(wrong)]).toEqual([])
  })
  it('lee los números como los escribe el teléfono', () => {
    expect([14, 300, 1200, 10000].map(readNumber)).toEqual(['じゅうよん', 'さんびゃく', 'せんにひゃく', 'いちまん'])
    const same = (a: string, b: string) => expect(sound(a, teacher.yomi)).toBe(sound(b, teacher.yomi))
    same('4時です', 'よじ です')
    same('7時半です', 'しちじはん です')
    same('3:30です', 'さんじはん です')
    same('九時です', 'くじ です')
    same('1,500円です', 'せんごひゃくえん です')
    same('五百円です', 'ごひゃくえん です')
    same('28歳です', 'にじゅうはっさい です')
    same('20歳です', 'はたち です')
    same('二人です', 'ふたり です')
    same('17', 'じゅうなな')
    same('水を下さい', 'みず を ください')
    same('駅はどこですか', 'えき は どこ です か')
  })
  it('una hora equivocada no vale', () => {
    const t = dealTurn({ scene: 'x', pool: 'h', answers: [{ t: '{} です。', r: 'x', es: 'x', same: true }] }, { h: [{ t: 'さんじ', r: 'x', es: 'x' }] })
    expect(judge(['3時です'], t.answers!, {}, teacher).kind).toBe('bien')
    expect(judge(['5時です'], t.answers!, {}, teacher).kind).not.toBe('bien')
  })
  it('cada clase enseña primero y luego conversa', () => {
    base.classes.forEach((c, i) => {
      const beats = planBasic(base, c.id, EMPTY_MEMORY, seeded(i + 2))
      expect(beats[0].part).toBe('Escucha y repite')
      expect(beats[beats.length - 1].part).toBe('Conversa')
      expect(beats.length, c.id).toBeGreaterThanOrEqual(20)
    })
  })
  it('la charla sin fin da para horas sin repetir seguido', () => {
    const talk = endless(base, base.classes.map((c) => c.id), seeded(9))
    const beats: Beat[] = Array.from({ length: 1000 }, () => talk.next().value as Beat)
    const deal = seeded(5)
    const asked = beats.map((b) => { const d = dealTurn(b.turn, base.pools, deal); return `${d.scene}|${d.say?.[0].t}` })
    expect(new Set(asked).size).toBeGreaterThan(450)
    // Con muchos comienzos distintos: nunca la misma pregunta dos veces seguidas, tampoco al entrar o salir de una charla.
    const end = (b: Beat) => { const all = b.talk && Object.values(b.talk.turns); return askedIn(all ? all[all.length - 1] : b.turn) }
    for (let s = 1; s <= 40; s++) for (const ids of [base.classes.map((c) => c.id), ['hola'], ['hola', 'gracias']]) {
      const gen = endless(base, ids, seeded(s * 77))
      let before = ''
      for (let i = 0; i < 300; i++) {
        const b = gen.next().value as Beat
        expect(askedIn(b.turn)).not.toBe(before)
        before = end(b)
      }
    }
    const one = endless(base, ['hola'], seeded(4))
    for (let i = 0; i < 60; i++) expect(base.classes[0].turns.concat(base.classes[0].talks[0].turns.t0)).toContainEqual((one.next().value as Beat).turn)
  })
  it('cada frase tiene su grabación', () => {
    const clips = voz as Record<string, string>
    for (const [t, f] of Object.entries(clips)) expect(existsSync(`public/voz/japones/${f}.m4a`), t).toBe(true)
    const all = [...turns, ...baseTurns.flatMap((t) => (t.pool ? base.pools[t.pool] : [undefined]).map((slot) => ({ ...t, say: t.say?.map((p) => fillSlot(p, slot)), answers: t.answers!.map((a) => (a.same ? { ...fillSlot(a, slot), reply: a.reply?.map((p) => fillSlot(p, slot)) } : a)) })))]
    const said = all.flatMap((t) => [...(t.say ?? []), ...t.answers!, ...t.answers!.flatMap((a) => a.reply ?? [])]).filter((p) => !p.t.includes('{}'))
    expect(said.map((p) => p.t.replace(/\s/g, '')).filter((t) => !(t in clips))).toEqual([])
  })
  it('ninguna charla queda sin nada que practicar', () => {
    for (const t of level.talks) expect(answersOf(t).length, t.id).toBeGreaterThanOrEqual(3)
  })
})
// Las líneas del profesor con hueco se llenan en el momento; el calentamiento ya debe venir lleno.
const b0 = (p: ReturnType<typeof planClass>, x: { t: string }) => p.beats.some((b) => b.part === 'Calentamiento' && b.turn.answers?.some((a) => a.t === x.t))
