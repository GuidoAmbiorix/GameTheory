// Misión semanal: cada quien promete días de estudio y la mesa ve si los cumple. Solo viajan números, nunca qué se estudia.
import type { TeamView } from '../types.js'
import type { Kv } from './kv.js'
import { MesaError, type Seated } from './members.js'

interface Entry {
  promise: number
  days: number
}
const DAY = 86_400_000
const TTL = 35 * 86_400
const keyOf = (week: string) => `mesa:semana:${week}`
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)
const int = (v: unknown, max: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max

export function createTeam(kv: Kv, seated: () => Promise<Seated[]>, now: () => number = Date.now) {
  /** Lunes de esa fecha a las 00:00, en UTC. */
  const monday = (ms: number) => Math.floor(ms / DAY) * DAY - ((new Date(ms).getUTCDay() + 6) % 7) * DAY

  return {
    async report(id: string, week: unknown, days: unknown, promise: unknown) {
      const at = typeof week === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(week) ? Date.parse(week) : NaN
      // Se aceptan la semana en curso y las vecinas: tu lunes local puede no ser el del servidor.
      if (Number.isNaN(at) || new Date(at).getUTCDay() !== 1 || Math.abs(at - monday(now())) > 7 * DAY) throw new MesaError(400, 'Semana inválida.')
      if (!int(days, 7) || (promise !== undefined && !int(promise, 7))) throw new MesaError(400, 'Los días van de 0 a 7.')
      const key = keyOf(week as string)
      const old = (await kv.hgetall<Entry>(key))[id] ?? { promise: 0, days: 0 }
      // Una promesa se puede subir, no bajar. Los días tampoco bajan: otro dispositivo puede ir atrasado.
      const next: Entry = { promise: Math.max(old.promise, promise ?? 0), days: Math.max(old.days, days) }
      if (next.promise === old.promise && next.days === old.days) return
      await kv.hset(key, { [id]: next })
      await kv.expire(key, TTL)
    },
    async view(): Promise<TeamView> {
      const seats = (await seated()).filter((s) => s.status === 'active')
      const base = monday(now())
      const weeks = await Promise.all(
        [-7, 0, 7].map(async (d) => {
          const week = iso(base + d * DAY)
          const all = await kv.hgetall<Entry>(keyOf(week))
          return { week, rows: seats.filter((s) => all[s.id]?.promise).map((s) => ({ seat: s.seat, name: s.name, ...all[s.id] })) }
        }),
      )
      return { weeks }
    },
  }
}
