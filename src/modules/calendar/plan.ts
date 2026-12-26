import type { EventRow, GoalRow, StudyKind } from '@/db/database'
import { addDays, dateOf, daysBetween, weekdayOf } from '@/modules/shared/day'

// Cálculos puros del calendario: qué toca cada día y si el ritmo alcanza para las metas.

export const occursOn = (e: EventRow, day: string) =>
  day >= e.day &&
  (!e.until || day <= e.until) &&
  !e.skip?.includes(day) &&
  (e.weekdays.length ? e.weekdays.includes(weekdayOf(day)) : e.day === day)

export const doneId = (uid: string, day: string) => `${uid}|${day}`

export interface Block {
  event: EventRow
  day: string
  done: boolean
}
export const blocksOn = (events: EventRow[], day: string, done: Set<string>): Block[] =>
  events.filter((e) => occursOn(e, day)).sort((a, b) => a.time.localeCompare(b.time)).map((event) => ({ event, day, done: done.has(doneId(event.uid, day)) }))

/** ¿Este bloque ayuda a esta meta? Leer un libro cuenta para la especialización a la que pertenece. */
export const helps = (e: EventRow, g: GoalRow, areaOf: (book: string) => string | undefined) =>
  !!e.ref && ((e.kind === g.kind && e.ref === g.ref) || (g.kind === 'ruta' && e.kind === 'libro' && areaOf(e.ref) === g.ref))

export interface Pace {
  /** Minutos agendados desde hoy hasta la fecha. */
  planned: number
  /** Minutos por semana que harían falta. */
  weekly: number
  /** Minutos por semana que faltan por agendar. */
  missing: number
  ok: boolean
  /** Día en que terminarías al ritmo agendado; null si no hay bloques suficientes. */
  finish: string | null
}

const HORIZON = 365 * 6
export function paceOf(remaining: number, events: EventRow[], today: string, deadline: string, done: Set<string> = new Set()): Pace {
  const days = Math.max(0, daysBetween(today, deadline)) + 1
  let planned = 0
  let sum = 0
  let finish: string | null = remaining <= 0 ? today : null
  for (let i = 0; i < HORIZON && (i < days || !finish); i++) {
    const day = addDays(today, i)
    const min = events.reduce((n, e) => n + (occursOn(e, day) && !done.has(doneId(e.uid, day)) ? e.minutes : 0), 0)
    if (i < days && deadline >= today) planned += min
    sum += min
    if (!finish && sum >= remaining) finish = day
  }
  const weeks = days / 7
  const ok = remaining <= planned
  return { planned, weekly: Math.ceil(remaining / weeks), missing: ok ? 0 : Math.ceil((remaining - planned) / weeks), ok, finish }
}

/** Traslado de un solo día de una repetición: ese día se salta y nace un bloque suelto. */
export function moveOne(e: EventRow, from: string, to: string, time: string, uid: string, at: string): EventRow[] {
  if (!e.weekdays.length) return [{ ...e, day: to, time, updatedAt: at }]
  const { until: _, ...rest } = e
  return [
    { ...e, skip: [...(e.skip ?? []), from], updatedAt: at },
    { ...rest, uid, day: to, time, weekdays: [], skip: [], updatedAt: at },
  ]
}

/** Primer día libre desde mañana para recuperar un bloque, a la misma hora. */
export function nextFree(events: EventRow[], today: string, time: string): string {
  for (let i = 1; i < 60; i++) {
    const day = addDays(today, i)
    if (!events.some((e) => occursOn(e, day) && e.time === time)) return day
  }
  return addDays(today, 1)
}

export interface PlanInput {
  kind: StudyKind
  ref: string
  name: string
  start: string
  end: string
  time: string
  minutes: number
  weekdays: number[]
  /** Minutos que faltan para terminar cada nivel, sin acumular. */
  levels: { n: number; title: string; minutes: number }[]
  /** Lo que pasa en la fecha final: «Viaje a Japón». */
  occasion?: string
}
/**
 * Plan completo: un bloque que se repite y una meta por nivel. Las fechas se reparten según lo que pesa cada nivel,
 * y dejan libre el último 10 % para repasar. Los uid son fijos: rehacer el plan lo reemplaza en vez de duplicarlo.
 */
export function makePlan(p: PlanInput, at: string): { event: EventRow; goals: GoalRow[] } {
  const uid = `plan-${p.kind}-${p.ref}`
  const total = p.levels.reduce((n, l) => n + l.minutes, 0)
  const span = Math.max(1, Math.round(daysBetween(p.start, p.end) * 0.9))
  let sum = 0
  const goals: GoalRow[] = p.levels.filter((l) => l.minutes > 0).map((l) => {
    sum += l.minutes
    return { uid: `${uid}-n${l.n}`, title: `${p.name}, nivel ${l.n}: ${l.title}`, kind: p.kind, ref: p.ref, level: l.n, day: addDays(p.start, Math.round((span * sum) / total)), updatedAt: at }
  })
  if (p.occasion) goals.push({ uid: `${uid}-fin`, title: p.occasion, kind: 'libre', day: p.end, updatedAt: at })
  return {
    event: { uid, title: p.name, kind: p.kind, ref: p.ref, day: p.start, time: p.time, minutes: p.minutes, weekdays: [...p.weekdays].sort(), until: p.end, skip: [], updatedAt: at },
    goals,
  }
}

// Exportar a Google Calendar, Apple u Outlook (iCalendar, RFC 5545).
const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
const flat = (day: string) => day.replace(/-/g, '')
const esc = (s: string) => s.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n')
const stamp = (day: string, time: string) => `${flat(day)}T${time.replace(':', '')}00`
/** Las líneas no pueden pasar de 75 bytes: se parten y siguen con un espacio. */
function fold(line: string): string {
  const out: string[] = []
  let cur = ''
  let size = 0
  for (const ch of line) {
    const b = new TextEncoder().encode(ch).length
    if (size + b > 73) {
      out.push(cur)
      cur = ' '
      size = 1
    }
    cur += ch
    size += b
  }
  return [...out, cur].join('\r\n')
}

export function toIcs(events: EventRow[], goals: GoalRow[], now: Date): string {
  const at = `${now.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Society//Calendario//ES', 'CALSCALE:GREGORIAN']
  const alarm = (trigger: string, text: string) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(text)}`, `TRIGGER:${trigger}`, 'END:VALARM']
  for (const e of events) {
    // La primera fecha debe ser una en que de verdad ocurre, o los calendarios la añaden de más.
    let first = e.day
    for (let i = 0; i < 400 && !occursOn(e, first); i++) first = addDays(first, 1)
    if (!occursOn(e, first)) continue
    lines.push('BEGIN:VEVENT', `UID:${e.uid}@the-society`, `DTSTAMP:${at}`, `DTSTART:${stamp(first, e.time)}`, `DURATION:PT${e.minutes}M`, `SUMMARY:${esc(e.title)}`)
    if (e.weekdays.length) lines.push(`RRULE:FREQ=WEEKLY;BYDAY=${e.weekdays.map((d) => BYDAY[d]).join(',')}${e.until ? `;UNTIL=${flat(e.until)}T235959` : ''}`)
    const skip = (e.skip ?? []).filter((d) => d > first)
    if (e.weekdays.length && skip.length) lines.push(`EXDATE:${skip.map((d) => stamp(d, e.time)).join(',')}`)
    lines.push(...alarm('-PT10M', e.title), 'END:VEVENT')
  }
  for (const g of goals) {
    if (g.doneAt) continue
    lines.push('BEGIN:VEVENT', `UID:${g.uid}@the-society`, `DTSTAMP:${at}`, `DTSTART;VALUE=DATE:${flat(g.day)}`, `SUMMARY:${esc(`Meta: ${g.title}`)}`, ...alarm('-P7D', g.title), 'END:VEVENT')
  }
  return [...lines, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n'
}

export const hours = (min: number) => (min < 60 ? `${Math.round(min)} min` : `${(min / 60).toLocaleString('es', { maximumFractionDigits: 1 })} h`)
export const weekdayNames = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
export const monthTitle = (day: string) => dateOf(day).toLocaleDateString('es', { month: 'long', year: 'numeric' })
