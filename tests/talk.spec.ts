import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import content from '@/content/hablar/japones/n01.json'
import prof from '@/content/hablar/japones/profesor.json'
import voz from '@/content/hablar/japones/voz.json'
import japones from '@/content/idiomas/japones.json'
import type { Course } from '@/modules/languages/course'
import { lookup } from '@/modules/languages/lookup'
import { answersOf, askOf, EMPTY_MEMORY, fillSlot, judge, planClass, remember, sound, validateTalks, type Answer, type TalkLevel, type Teacher, type Turn } from '@/modules/languages/talk'

const level = content as unknown as TalkLevel
const teacher = prof as unknown as Teacher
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
  it('cada frase tiene su grabación', () => {
    const clips = voz as Record<string, string>
    for (const [t, f] of Object.entries(clips)) expect(existsSync(`public/voz/japones/${f}.m4a`), t).toBe(true)
    const said = turns.flatMap((t) => [...(t.say ?? []), ...t.answers!, ...t.answers!.flatMap((a) => a.reply ?? [])]).filter((p) => !p.t.includes('{}'))
    expect(said.map((p) => p.t.replace(/\s/g, '')).filter((t) => !(t in clips))).toEqual([])
  })
  it('ninguna charla queda sin nada que practicar', () => {
    for (const t of level.talks) expect(answersOf(t).length, t.id).toBeGreaterThanOrEqual(3)
  })
})
// Las líneas del profesor con hueco se llenan en el momento; el calentamiento ya debe venir lleno.
const b0 = (p: ReturnType<typeof planClass>, x: { t: string }) => p.beats.some((b) => b.part === 'Calentamiento' && b.turn.answers?.some((a) => a.t === x.t))
