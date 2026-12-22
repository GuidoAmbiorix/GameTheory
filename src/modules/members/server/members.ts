// Miembros de la mesa: sillas, claves y sesiones. Solo guarda huellas; ninguna clave se puede recuperar.
import { SEAT_COUNT, type AdminSeat, type AdminView, type Departed, type SeatStatus } from '../types.js'
import type { Kv } from './kv.js'

export const MEMBER_TTL = 30 * 86_400
export const ADMIN_TTL = 30 * 60
export const KEEP_TTL = 30 * 86_400
const SEATS = 'mesa:sillas'
const SEEN = 'mesa:visto'
const LEFT = 'mesa:salidas'

export interface Member {
  id: string
  name: string
  keyHash: string
  status: SeatStatus
  createdAt: string
}
export type Seated = Member & { seat: number }

export class MesaError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

export const saveKey = (id: string) => `partida:m:${id}`

export async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

const hex = (bytes: number) => [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, '0')).join('')

// Sin letras que se confunden (0/O, 1/I/L).
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
function newKey(): string {
  const c = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => ALPHABET[b % ALPHABET.length]).join('')
  return `MESA-${c.slice(0, 4)}-${c.slice(4, 8)}-${c.slice(8)}`
}

/** Acepta la clave con o sin guiones, espacios o prefijo. */
export function normalizeKey(input: string): string {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, '')
  const c = raw.length === 16 && raw.startsWith('MESA') ? raw.slice(4) : raw
  return `MESA-${c.slice(0, 4)}-${c.slice(4, 8)}-${c.slice(8)}`
}

function cleanName(name: unknown): string {
  const n = typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : ''
  if (!n || n.length > 40) throw new MesaError(400, 'El nombre debe tener entre 1 y 40 caracteres.')
  return n
}

function checkSeat(seat: unknown): number {
  if (!Number.isInteger(seat) || (seat as number) < 1 || (seat as number) > SEAT_COUNT) throw new MesaError(400, `La silla debe ser un número del 1 al ${SEAT_COUNT}.`)
  return seat as number
}

export function createMembers(kv: Kv, adminHash: string | undefined, now: () => number = Date.now) {
  const iso = () => new Date(now()).toISOString()

  async function seated(): Promise<Seated[]> {
    const all = await kv.hgetall<Member>(SEATS)
    return Object.entries(all)
      .map(([seat, m]) => ({ ...m, seat: Number(seat) }))
      .sort((a, b) => a.seat - b.seat)
  }

  async function at(seat: unknown): Promise<Seated> {
    const n = checkSeat(seat)
    const m = (await seated()).find((s) => s.seat === n)
    if (!m) throw new MesaError(404, `La silla ${n} está vacía.`)
    return m
  }

  const store = ({ seat, ...m }: Seated) => kv.hset(SEATS, { [seat]: m })

  async function departed(): Promise<Departed[]> {
    const all = Object.values(await kv.hgetall<Departed>(LEFT))
    const limit = now() - KEEP_TTL * 1000
    const old = all.filter((d) => Date.parse(d.leftAt) <= limit)
    await Promise.all(old.map((d) => kv.hdel(LEFT, d.id)))
    return all.filter((d) => !old.includes(d)).sort((a, b) => b.leftAt.localeCompare(a.leftAt))
  }

  return {
    seated,

    // Sesiones de miembro
    async enter(key: string): Promise<{ member: Seated; token: string } | null> {
      const keyHash = await sha256(normalizeKey(key))
      const member = (await seated()).find((m) => m.keyHash === keyHash)
      if (!member) return null
      if (member.status !== 'active') throw new MesaError(403, 'Tu silla está suspendida. Habla con el administrador.')
      const token = hex(32)
      await kv.set(`mesa:sesion:${await sha256(token)}`, { id: member.id, keyHash }, MEMBER_TTL)
      return { member, token }
    },
    /** Relee la silla en cada petición: suspender, vaciar o cambiar la clave corta el acceso al instante. */
    async member(token: string | null): Promise<Seated | null> {
      if (!token) return null
      const s = await kv.get<{ id: string; keyHash: string }>(`mesa:sesion:${await sha256(token)}`)
      if (!s) return null
      const m = (await seated()).find((x) => x.id === s.id && x.keyHash === s.keyHash && x.status === 'active')
      if (!m) return null
      await kv.hset(SEEN, { [m.id]: iso() })
      return m
    },
    leave: async (token: string) => kv.del(`mesa:sesion:${await sha256(token)}`),

    // Sesión del panel
    async adminLogin(code: string): Promise<string | null> {
      if (!adminHash || !/^[0-9a-f]{64}$/i.test(adminHash)) throw new MesaError(503, 'El panel aún no tiene código de admin configurado.')
      if ((await sha256(code)) !== adminHash.toLowerCase()) return null
      const token = hex(32)
      await kv.set(`mesa:admin:${await sha256(token)}`, adminHash, ADMIN_TTL)
      return token
    },
    /** Renueva la media hora con cada uso. Cambiar el código cierra las sesiones anteriores. */
    async isAdmin(token: string | null): Promise<boolean> {
      if (!token || !adminHash) return false
      const key = `mesa:admin:${await sha256(token)}`
      if ((await kv.get<string>(key)) !== adminHash) return false
      await kv.expire(key, ADMIN_TTL)
      return true
    },
    adminLogout: async (token: string) => kv.del(`mesa:admin:${await sha256(token)}`),

    // Acciones del admin
    async view(): Promise<AdminView> {
      const [list, seen, left] = await Promise.all([seated(), kv.hgetall<string>(SEEN), departed()])
      const seats: AdminSeat[] = list.map(({ keyHash: _, ...m }) => ({ ...m, lastSeen: seen[m.id] ?? null }))
      return { seats, departed: left }
    },
    async assign(seat: unknown, name: unknown, returning?: unknown): Promise<string> {
      const n = checkSeat(seat)
      const clean = cleanName(name)
      const back = returning ? (await departed()).find((d) => d.id === returning) : undefined
      if (returning && !back) throw new MesaError(404, 'Esa persona ya no está en la lista de salidas.')
      const key = newKey()
      const m: Member = { id: back?.id ?? hex(8), name: clean, keyHash: await sha256(key), status: 'active', createdAt: iso() }
      if (!(await kv.hsetnx(SEATS, String(n), m))) throw new MesaError(409, `La silla ${n} ya está ocupada.`)
      if (back) {
        await kv.expire(saveKey(back.id), null)
        await kv.hdel(LEFT, back.id)
      }
      return key
    },
    async rename(seat: unknown, name: unknown) {
      await store({ ...(await at(seat)), name: cleanName(name) })
    },
    /** A una silla vacía, mueve; a una ocupada, intercambia. */
    async move(seat: unknown, to: unknown) {
      const { seat: from, ...a } = await at(seat)
      const n = checkSeat(to)
      if (n === from) return
      const other = (await seated()).find((s) => s.seat === n)
      if (other) {
        const { seat: _, ...b } = other
        await kv.hset(SEATS, { [n]: a, [from]: b })
      } else {
        await kv.hset(SEATS, { [n]: a })
        await kv.hdel(SEATS, String(from))
      }
    },
    async vacate(seat: unknown) {
      const m = await at(seat)
      await kv.hset(LEFT, { [m.id]: { id: m.id, name: m.name, leftAt: iso() } satisfies Departed })
      await kv.hdel(SEATS, String(m.seat))
      await kv.hdel(SEEN, m.id)
      await kv.expire(saveKey(m.id), KEEP_TTL)
    },
    async newKey(seat: unknown): Promise<string> {
      const m = await at(seat)
      const key = newKey()
      await store({ ...m, keyHash: await sha256(key) })
      return key
    },
    async setStatus(seat: unknown, status: SeatStatus) {
      await store({ ...(await at(seat)), status })
    },
  }
}

export type Members = ReturnType<typeof createMembers>
