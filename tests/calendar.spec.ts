import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { reactive } from 'vue'
import { db, type EventRow } from '@/db/database'
import { addDays, daysBetween, mondayOf } from '@/modules/shared/day'
import { blocksOn, doneId, makePlan, moveOne, nextFree, occursOn, paceOf, toIcs } from '@/modules/calendar/plan'
import { deleteEvent, goalStates, levelLoads, saveEvents, savePlan, skipDay, toggleBlock } from '@/modules/calendar/data'
import { loadCourses, gameOf } from '@/modules/languages/courses'
import { recordLesson } from '@/modules/games/records'
import { mergeDoc } from '@/modules/sync/doc'
import { emptyDoc } from '@/modules/sync/merge'

const at = '2026-12-26T12:00:00.000Z'
const today = '2026-12-26'
const trip = '2027-11-10'
const block = (x: Partial<EventRow> = {}): EventRow => ({ uid: 'a', title: 'Japonés', kind: 'idioma', ref: 'japones', day: today, time: '07:00', minutes: 45, weekdays: [1, 2, 3, 4, 5], updatedAt: at, ...x })

describe('días', () => {
  it('suma y resta sin saltar por cambios de hora o de año', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(daysBetween(today, trip)).toBe(319)
    expect(mondayOf('2026-12-27')).toBe('2026-12-21')
  })
})

describe('repeticiones', () => {
  it('ocurre solo en sus días, entre fechas y sin los saltados', () => {
    const e = block({ until: '2027-01-10', skip: ['2026-12-29'] })
    expect(['2026-12-25', '2026-12-26', '2026-12-28', '2026-12-29', '2027-01-08', '2027-01-11'].map((d) => occursOn(e, d))).toEqual([false, false, true, false, true, false])
    expect(occursOn(block({ weekdays: [] }), today)).toBe(true)
  })
  it('mover un día no toca los demás', () => {
    const [rest, one] = moveOne(block(), '2026-12-28', '2027-01-02', '10:00', 'b', at)
    expect(occursOn(rest, '2026-12-28')).toBe(false)
    expect(occursOn(rest, '2026-12-29')).toBe(true)
    expect(blocksOn([rest, one], '2027-01-02', new Set()).map((b) => b.event.uid)).toEqual(['b'])
  })
  it('busca el primer día con esa hora libre', () => expect(nextFree([block()], '2026-12-27', '07:00')).toBe('2027-01-02'))
})

describe('ritmo', () => {
  it('dice si alcanza y cuándo terminarías', () => {
    const e = [block({ minutes: 60 })]
    expect(paceOf(300, e, '2026-12-28', '2027-01-01')).toMatchObject({ ok: true, planned: 300, finish: '2027-01-01' })
    expect(paceOf(360, e, '2026-12-28', '2027-01-01')).toMatchObject({ ok: false, finish: '2027-01-04' })
    expect(paceOf(60, [], '2026-12-28', '2027-01-01')).toMatchObject({ ok: false, finish: null })
    expect(paceOf(0, [], '2026-12-28', '2027-01-01').ok).toBe(true)
  })
  it('lo ya hecho hoy no se cuenta como tiempo por venir', () =>
    expect(paceOf(60, [block()], '2026-12-28', '2026-12-28', new Set([doneId('a', '2026-12-28')])).planned).toBe(0))
})

describe('agenda para el teléfono', () => {
  it('empieza en un día real, respeta excepciones y no pasa de 75 bytes por línea', () => {
    const ics = toIcs([block({ skip: ['2026-12-30'], until: trip, title: 'Japonés; leer, hablar y entender muchísimas conversaciones en la estación' })], [{ uid: 'g', title: 'Viaje', kind: 'libre', day: trip, updatedAt: at }], new Date(at))
    expect(ics).toContain('DTSTART:20261228T070000')
    expect(ics).toContain('EXDATE:20261230T070000')
    expect(ics.replace(/\r\n /g, '')).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;UNTIL=20271110T235959')
    expect(ics).toContain('DTSTART;VALUE=DATE:20271110')
    for (const l of ics.split('\r\n')) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75)
  })
})

describe('con la base de datos', () => {
  beforeEach(async () => {
    await Promise.all(db.tables.map((t) => t.clear()))
    await loadCourses()
  })
  const plan = async () => makePlan({ kind: 'idioma', ref: 'japones', name: 'Japonés', start: today, end: trip, time: '07:00', minutes: 45, weekdays: [1, 2, 3, 4, 5], levels: (await levelLoads('idioma', 'japones')).slice(0, 10), occasion: 'Viaje a Japón' }, at)

  it('el plan del viaje cabe a 45 minutos de lunes a viernes, con una meta por nivel', async () => {
    const p = await plan()
    await savePlan(p.event, p.goals)
    const states = await goalStates(new Date(2026, 11, 26, 9))
    expect(states).toHaveLength(11)
    expect(states.at(-1)!.goal).toMatchObject({ title: 'Viaje a Japón', day: trip })
    expect(states.slice(0, 10).every((s) => s.pace?.ok)).toBe(true)
  })
  it('terminar lecciones baja lo que falta, y rehacer el plan no duplica', async () => {
    const before = (await levelLoads('idioma', 'japones'))[0].minutes
    const p = await plan()
    await savePlan(p.event, p.goals)
    const { courses } = await import('@/modules/languages/courses')
    for (const l of courses.value[0].levels[0].lessons) await recordLesson(gameOf('japones'), l.id)
    expect(before).toBeGreaterThan(0)
    expect((await levelLoads('idioma', 'japones'))[0].minutes).toBe(0)
    const again = await plan()
    await savePlan(again.event, again.goals)
    expect(await db.events.count()).toBe(1)
    expect(await db.goals.count()).toBe(10)
  })
  it('guarda lo que viene de un formulario, con listas reactivas', async () => {
    await saveEvents([reactive(block({ skip: ['2026-12-29'] }))])
    expect(await db.events.get('a')).toMatchObject({ weekdays: [1, 2, 3, 4, 5], skip: ['2026-12-29'] })
  })
  it('lo borrado y lo desmarcado no vuelve al sincronizar', async () => {
    await saveEvents([block(), block({ uid: 'b' })])
    await toggleBlock('b', '2026-12-28', true)
    const old = { ...emptyDoc(), tables: { ...emptyDoc().tables, events: await db.events.toArray(), eventDone: await db.eventDone.toArray() } }
    await skipDay('b', '2026-12-29')
    await toggleBlock('b', '2026-12-28', false)
    await deleteEvent('a')
    await mergeDoc(db, old)
    expect((await db.events.toArray()).map((e) => [e.uid, e.skip])).toEqual([['b', ['2026-12-29']]])
    expect(await db.eventDone.count()).toBe(0)
  })
})
