import type { AdminResult, TableView } from '../types.js'
import type { Kv } from './kv.js'
import { createSaves } from './partida.js'
import { createTeam } from './equipo.js'
import { ADMIN_TTL, createMembers, MEMBER_TTL, MesaError, type Seated } from './members.js'

const MAX_TRIES = 8
const TRIES_TTL = 15 * 60
const MEMBER_COOKIE = 'mesa'
const ADMIN_COOKIE = 'mesa_admin'

const json = (body: unknown, status = 200, cookie?: string) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store', ...(cookie ? { 'set-cookie': cookie } : {}) } })

function readCookie(req: Request, name: string): string | null {
  const part = (req.headers.get('cookie') ?? '').split(/;\s*/).find((c) => c.startsWith(`${name}=`))
  return part ? part.slice(name.length + 1) : null
}

const cookie = (name: string, value: string, path: string, ttl: number) => `${name}=${value}; Path=${path}; Max-Age=${ttl}; HttpOnly; Secure; SameSite=Strict`

async function body(req: Request): Promise<Record<string, unknown>> {
  // Exigir JSON impide que un formulario de otra página dispare acciones.
  if (!req.headers.get('content-type')?.includes('application/json')) throw new MesaError(415, 'Se esperaba JSON.')
  const text = await req.text()
  if (text.length > 2000) throw new MesaError(413, 'Petición demasiado grande.')
  try {
    const v: unknown = JSON.parse(text)
    if (v && typeof v === 'object' && !Array.isArray(v)) return v as Record<string, unknown>
  } catch {
    /* cae al error de abajo */
  }
  throw new MesaError(400, 'JSON inválido.')
}

export function createApi(kv: Kv, adminHash: string | undefined, now?: () => number) {
  const members = createMembers(kv, adminHash, now)

  /** Cuenta solo los fallos, por IP. Vercel fija x-real-ip; el cliente no puede falsearla. */
  async function guarded<T>(req: Request, kind: string, attempt: () => Promise<T | null>, wrong: string): Promise<T> {
    const key = `mesa:intentos:${kind}:${req.headers.get('x-real-ip') ?? 'local'}`
    if (Number((await kv.get<number>(key)) ?? 0) >= MAX_TRIES) throw new MesaError(429, 'Demasiados intentos. Espera 15 minutos.')
    const ok = await attempt()
    if (ok === null) {
      await kv.incr(key, TRIES_TTL)
      throw new MesaError(401, wrong)
    }
    await kv.del(key)
    return ok
  }

  const handle = (fn: (req: Request) => Promise<Response>) => async (req: Request) => {
    try {
      return await fn(req)
    } catch (e) {
      if (e instanceof MesaError) return json({ error: e.message }, e.status)
      console.error('[mesa]', e)
      return json({ error: 'Error del servidor.' }, 500)
    }
  }

  async function table(me: Seated): Promise<TableView> {
    const seats = (await members.seated()).filter((s) => s.status === 'active').map(({ seat, name }) => ({ seat, name }))
    return { me: { id: me.id, seat: me.seat, name: me.name }, seats }
  }

  const mesa = handle(async (req) => {
    const token = readCookie(req, MEMBER_COOKIE)
    if (req.method === 'GET') {
      const me = await members.member(token)
      if (!me) throw new MesaError(401, 'Entra con tu clave.')
      return json(await table(me))
    }
    if (req.method === 'POST') {
      const { key } = await body(req)
      if (typeof key !== 'string') throw new MesaError(400, 'Falta la clave.')
      const { member, token: fresh } = await guarded(req, 'miembro', () => members.enter(key), 'Esa clave no es válida.')
      return json(await table(member), 200, cookie(MEMBER_COOKIE, fresh, '/api', MEMBER_TTL))
    }
    if (req.method === 'DELETE') {
      if (token) await members.leave(token)
      return json({ ok: true }, 200, cookie(MEMBER_COOKIE, '', '/api', 0))
    }
    throw new MesaError(405, 'Método no permitido.')
  })

  const admin = handle(async (req) => {
    const token = readCookie(req, ADMIN_COOKIE)
    const keep = (t: string) => cookie(ADMIN_COOKIE, t, '/api/admin', ADMIN_TTL)
    if (req.method !== 'GET' && req.method !== 'POST') throw new MesaError(405, 'Método no permitido.')

    const input = req.method === 'POST' ? await body(req) : {}
    if (input.action === 'login') {
      const { code } = input
      if (typeof code !== 'string') throw new MesaError(400, 'Falta el código.')
      const fresh = await guarded(req, 'admin', () => members.adminLogin(code), 'Ese código no es válido.')
      return json(await members.view(), 200, keep(fresh))
    }
    if (!token || !(await members.isAdmin(token))) throw new MesaError(401, 'Entra con tu código de admin.')
    if (req.method === 'GET') return json(await members.view(), 200, keep(token))

    let key: string | undefined
    switch (input.action) {
      case 'logout':
        await members.adminLogout(token)
        return json({ ok: true }, 200, cookie(ADMIN_COOKIE, '', '/api/admin', 0))
      case 'assign':
        key = await members.assign(input.seat, input.name, input.returning)
        break
      case 'rename':
        await members.rename(input.seat, input.name)
        break
      case 'move':
        await members.move(input.seat, input.to)
        break
      case 'vacate':
        await members.vacate(input.seat)
        break
      case 'newKey':
        key = await members.newKey(input.seat)
        break
      case 'suspend':
        await members.setStatus(input.seat, 'suspended')
        break
      case 'resume':
        await members.setStatus(input.seat, 'active')
        break
      default:
        throw new MesaError(400, 'Acción desconocida.')
    }
    return json({ ...(await members.view()), ...(key ? { key } : {}) } satisfies AdminResult, 200, keep(token))
  })

  const partida = handle(createSaves(kv, (req) => members.member(readCookie(req, MEMBER_COOKIE))))
  const team = createTeam(kv, members.seated, now)
  const equipo = handle(async (req) => {
    if (req.method !== 'GET' && req.method !== 'POST') throw new MesaError(405, 'Método no permitido.')
    const me = await members.member(readCookie(req, MEMBER_COOKIE))
    if (!me) throw new MesaError(401, 'Entra con tu clave.')
    if (req.method === 'POST') {
      const { week, days, promise } = await body(req)
      await team.report(me.id, week, days, promise)
    }
    return json(await team.view())
  })
  return { mesa, admin, partida, equipo }
}
