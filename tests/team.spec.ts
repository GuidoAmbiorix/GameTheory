import { beforeEach, describe, expect, it } from 'vitest'
import { memoryKv, type Kv } from '@/modules/members/server/kv'
import { createTeam } from '@/modules/members/server/equipo'
import { createApi } from '@/modules/members/server/http'
import type { Seated } from '@/modules/members/server/members'
import { earned, studyDays, teamState } from '@/modules/members/team'

const seat = (n: number, status: Seated['status'] = 'active'): Seated => ({ id: `m${n}`, seat: n, name: `P${n}`, keyHash: '', status, createdAt: '' })
const now = () => Date.parse('2026-12-26T12:00:00Z') // sábado
const WEEK = '2026-12-21'
let kv: Kv
beforeEach(() => void (kv = memoryKv(now)))

describe('misión de la semana en el servidor', () => {
  const team = () => createTeam(kv, async () => [seat(1), seat(2), seat(3, 'suspended')], now)
  const rows = async () => (await team().view()).weeks.find((w) => w.week === WEEK)!.rows

  it('una promesa sube pero no baja, y los días atrasados no restan', async () => {
    await team().report('m1', WEEK, 3, 4)
    await team().report('m1', WEEK, 1, 2)
    expect(await rows()).toEqual([{ seat: 1, name: 'P1', promise: 4, days: 3 }])
    await team().report('m1', WEEK, 4, undefined)
    expect((await rows())[0]).toMatchObject({ promise: 4, days: 4 })
  })
  it('acepta la semana anterior y la siguiente a cualquier hora', async () => {
    for (const w of ['2026-12-14', '2026-12-28']) await team().report('m1', w, 2, 2)
    expect((await team().view()).weeks.map((w) => [w.week, w.rows.length])).toEqual([['2026-12-14', 1], [WEEK, 0], ['2026-12-28', 1]])
  })
  it('solo enseña a quien prometió y sigue sentado', async () => {
    await team().report('m1', WEEK, 2, undefined)
    await team().report('m3', WEEK, 2, 2)
    expect(await rows()).toEqual([])
  })
  it('rechaza semanas y días imposibles', async () => {
    for (const [w, d, p] of [['2026-12-22', 1, 1], ['2026-11-02', 1, 1], ['x', 1, 1], [WEEK, 8, 1], [WEEK, 1, 9], [WEEK, 1.5, 1], [WEEK, '1', 1]]) await expect(team().report('m1', w, d, p)).rejects.toThrow()
  })
  it('sin sesión no entrega nada', async () => {
    const req = { method: 'GET', headers: { get: () => null } } as unknown as Request
    expect((await createApi(kv, undefined, now).equipo(req)).status).toBe(401)
  })
})

describe('reglas de la misión', () => {
  const r = (n: number, promise: number, days: number) => ({ seat: n, name: `P${n}`, promise, days })
  it('hacen falta dos y cumplir el 80 %', () => {
    expect(teamState([r(1, 5, 5)]).won).toBe(false)
    expect(teamState([r(1, 5, 5), r(2, 5, 3)])).toMatchObject({ done: 8, target: 8, won: true })
    expect(teamState([r(1, 5, 5), r(2, 5, 2)]).won).toBe(false)
  })
  it('lo que hagas de más no tapa a otra persona, y el premio exige cumplir lo tuyo', () => {
    expect(teamState([r(1, 2, 7), r(2, 5, 2)])).toMatchObject({ done: 4, won: false })
    const rows = [r(1, 5, 5), r(2, 5, 3)]
    expect([earned(rows, 1), earned(rows, 2), earned(rows, 3)]).toEqual([true, false, false])
  })
  it('cuenta días distintos dentro de la semana local', () =>
    expect(studyDays(['2026-12-20T12:00:00', '2026-12-21T08:00:00', '2026-12-21T20:00:00', '2026-12-27T23:00:00', '2026-12-28T00:10:00'], WEEK)).toBe(2))
})
