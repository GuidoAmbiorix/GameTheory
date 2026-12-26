import { beforeEach, describe, expect, it } from 'vitest'
import { memoryKv, type Kv } from '@/modules/members/server/kv'
import { createApi } from '@/modules/members/server/http'
import { saveKey, sha256 } from '@/modules/members/server/members'
import { emptyDoc } from '@/modules/sync/merge'
import type { AdminResult } from '@/modules/members/types'

const CODE = 'codigo-de-prueba-largo'
const DAY = 86_400_000
let clock = 0
let kv: Kv
let api: ReturnType<typeof createApi>

beforeEach(async () => {
  clock = Date.parse('2026-12-22T12:00:00Z')
  kv = memoryKv(() => clock)
  api = createApi(kv, await sha256(CODE), () => clock)
})

function client(handler: (r: Request) => Promise<Response>) {
  let jar = ''
  return async (method: string, body?: unknown, headers: Record<string, string> = {}) => {
    // jsdom no deja escribir la cabecera Cookie en un Request real; se simula lo que usa el servidor.
    const h: Record<string, string> = { cookie: jar, 'content-type': 'application/json', ...headers }
    const req = { method, headers: { get: (k: string) => h[k] ?? null }, text: async () => JSON.stringify(body) } as unknown as Request
    const res = await handler(req)
    const set = res.headers.get('set-cookie')
    if (set) jar = set.split(';')[0]
    return { status: res.status, set, data: (await res.json()) as AdminResult & { error?: string; me?: { seat: number; id: string } } }
  }
}
const member = () => client((r) => api.mesa(r))
async function admin() {
  const c = client((r) => api.admin(r))
  await c('POST', { action: 'login', code: CODE })
  return c
}

describe('panel de admin', () => {
  it('sin sesión no enseña ni cambia nada', async () => {
    const c = client((r) => api.admin(r))
    expect((await c('GET')).status).toBe(401)
    expect((await c('POST', { action: 'assign', seat: 1, name: 'X' })).status).toBe(401)
    expect((await c('POST', { action: 'login', code: 'otro' })).status).toBe(401)
    expect(await kv.hgetall('mesa:sillas')).toEqual({})
  })

  it('sin código configurado queda cerrado', async () => {
    api = createApi(kv, undefined)
    const c = client((r) => api.admin(r))
    expect((await c('POST', { action: 'login', code: '' })).status).toBe(503)
  })

  it('caduca a los 30 minutos sin uso y se renueva al usarlo', async () => {
    const c = await admin()
    clock += 20 * 60_000
    expect((await c('GET')).status).toBe(200)
    clock += 20 * 60_000
    expect((await c('GET')).status).toBe(200)
    clock += 31 * 60_000
    expect((await c('GET')).status).toBe(401)
  })

  it('bloquea tras ocho fallos y abre a los 15 minutos', async () => {
    const c = client((r) => api.admin(r))
    for (let i = 0; i < 8; i++) await c('POST', { action: 'login', code: 'mal' }, { 'x-real-ip': '1.1.1.1' })
    expect((await c('POST', { action: 'login', code: CODE }, { 'x-real-ip': '1.1.1.1' })).status).toBe(429)
    expect((await c('POST', { action: 'login', code: CODE }, { 'x-real-ip': '2.2.2.2' })).status).toBe(200)
    clock += 15 * 60_000 + 1
    expect((await c('POST', { action: 'login', code: CODE }, { 'x-real-ip': '1.1.1.1' })).status).toBe(200)
  })

  it('la cookie es solo del servidor y solo de esta web', async () => {
    const r = await client((q) => api.admin(q))('POST', { action: 'login', code: CODE })
    expect(r.set).toMatch(/HttpOnly; Secure; SameSite=Strict/)
  })

  it('exige JSON', async () => {
    const c = await admin()
    expect((await c('POST', { action: 'assign', seat: 1, name: 'X' }, { 'content-type': 'text/plain' })).status).toBe(415)
  })
})

describe('sillas', () => {
  it('diez sillas y ni una más', async () => {
    const a = await admin()
    for (let s = 1; s <= 10; s++) expect((await a('POST', { action: 'assign', seat: s, name: `P${s}` })).status).toBe(200)
    expect((await a('POST', { action: 'assign', seat: 11, name: 'Once' })).status).toBe(400)
    expect((await a('POST', { action: 'assign', seat: 3, name: 'Otra' })).status).toBe(409)
    expect((await a('GET')).data.seats).toHaveLength(10)
  })

  it('dos asignaciones a la vez: solo entra una', async () => {
    const a = await admin()
    const r = await Promise.all(['A', 'B'].map((name) => a('POST', { action: 'assign', seat: 5, name })))
    expect(r.map((x) => x.status).sort()).toEqual([200, 409])
  })

  it('la clave se ve una vez y nunca se guarda', async () => {
    const a = await admin()
    const { data } = await a('POST', { action: 'assign', seat: 1, name: ' Ana  P ' })
    expect(data.key).toMatch(/^MESA-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/)
    expect(data.seats[0].name).toBe('Ana P')
    const later = await a('GET')
    expect(JSON.stringify(later.data)).not.toMatch(/key/i)
    expect(JSON.stringify(await kv.hgetall('mesa:sillas'))).not.toContain(data.key)
  })

  it('mueve a una vacía e intercambia con una ocupada', async () => {
    const a = await admin()
    await a('POST', { action: 'assign', seat: 1, name: 'Ana' })
    await a('POST', { action: 'assign', seat: 2, name: 'Beto' })
    const names = (d: AdminResult) => d.seats.map((s) => `${s.seat}${s.name}`)
    expect(names((await a('POST', { action: 'move', seat: 1, to: 2 })).data)).toEqual(['1Beto', '2Ana'])
    expect(names((await a('POST', { action: 'move', seat: 1, to: 7 })).data)).toEqual(['2Ana', '7Beto'])
  })
})

describe('miembros', () => {
  async function seatAna() {
    const a = await admin()
    const key = (await a('POST', { action: 'assign', seat: 4, name: 'Ana' })).data.key!
    const m = member()
    return { a, m, key, enter: await m('POST', { key: key.toLowerCase().replace(/-/g, ' ') }) }
  }

  it('entra con su clave y ve la mesa', async () => {
    const { m, enter } = await seatAna()
    expect(enter.status).toBe(200)
    expect((await m('GET')).data).toMatchObject({ me: { seat: 4, name: 'Ana' }, seats: [{ seat: 4, name: 'Ana' }] })
    expect((await member()('GET')).status).toBe(401)
    expect((await member()('POST', { key: 'MESA-AAAA-AAAA-AAAA' })).status).toBe(401)
  })

  it('una sesión de miembro no abre el panel', async () => {
    const { m } = await seatAna()
    await m('GET')
    const c = client((r) => api.admin(r))
    expect((await c('GET')).status).toBe(401)
  })

  it('suspender, cambiar la clave o vaciar corta el acceso al instante', async () => {
    const { a, m, key } = await seatAna()
    await a('POST', { action: 'suspend', seat: 4 })
    expect((await m('GET')).status).toBe(401)
    expect((await m('POST', { key })).status).toBe(403)
    await a('POST', { action: 'resume', seat: 4 })
    expect((await m('GET')).status).toBe(200)
    const fresh = (await a('POST', { action: 'newKey', seat: 4 })).data.key!
    expect((await m('GET')).status).toBe(401)
    expect((await m('POST', { key })).status).toBe(401)
    expect((await m('POST', { key: fresh })).status).toBe(200)
    await a('POST', { action: 'vacate', seat: 4 })
    expect((await m('GET')).status).toBe(401)
  })

  it('quien vuelve antes de 30 días recupera su progreso; después se borra', async () => {
    const { a, enter } = await seatAna()
    const id = enter.data.me!.id
    await kv.set(saveKey(id), { x: 1 })
    await a('POST', { action: 'vacate', seat: 4 })
    clock += 29 * DAY
    const b = await admin()
    const back = await b('POST', { action: 'assign', seat: 9, name: 'Ana', returning: id })
    expect(back.data).toMatchObject({ seats: [{ id, seat: 9 }], departed: [] })
    clock += 60 * DAY
    expect(await kv.get(saveKey(id))).toEqual({ x: 1 })
    const c = await admin()
    await c('POST', { action: 'vacate', seat: 9 })
    clock += 31 * DAY
    expect(await kv.get(saveKey(id))).toBeNull()
    expect((await (await admin())('GET')).data.departed).toEqual([])
  })

  it('salir cierra la sesión', async () => {
    const { m } = await seatAna()
    expect((await m('DELETE')).status).toBe(200)
    expect((await m('GET')).status).toBe(401)
  })
})

describe('progreso', () => {
  const save = client((r) => api.partida(r))
  const doc = (at: string) => ({ ...emptyDoc(), records: { ...emptyDoc().records, progress: [{ bookSlug: 'b', chapter: 1, readAt: at }] } })

  it('sin sesión ni código no entrega nada', async () => {
    expect((await save('GET')).status).toBe(401)
    expect((await save('PUT', doc('2026-01-01'))).status).toBe(401)
  })

  it('el código GT- anterior sigue entregando su progreso, pero no deja escribir', async () => {
    const h = { 'x-partida': 'GT-AAAA-BBBB-CCCC' }
    await kv.set(`partida:${await sha256(h['x-partida'])}`, doc('2026-01-01'))
    expect((await save('PUT', doc('2026-02-01'), h)).status).toBe(405)
    expect((await save('GET', undefined, h)).data).toMatchObject({ records: { progress: [{ bookSlug: 'b', readAt: '2026-01-01' }] } })
  })

  it('cada miembro tiene el suyo, y una clave nueva no lo borra', async () => {
    const a = await admin()
    const keys = [(await a('POST', { action: 'assign', seat: 1, name: 'Ana' })).data.key!, (await a('POST', { action: 'assign', seat: 2, name: 'Beto' })).data.key!]
    const jar = async (key: string) => (await member()('POST', { key })).set!.split(';')[0]
    const [ana, beto] = [await jar(keys[0]), await jar(keys[1])]
    await save('PUT', doc('2026-01-01'), { cookie: ana })
    expect((await save('GET', undefined, { cookie: beto })).data).toMatchObject({ records: { progress: [] } })
    const fresh = (await a('POST', { action: 'newKey', seat: 1 })).data.key!
    expect((await save('GET', undefined, { cookie: ana })).status).toBe(401)
    expect((await save('GET', undefined, { cookie: await jar(fresh) })).data).toMatchObject({ records: { progress: [{ bookSlug: 'b' }] } })
  })
})
