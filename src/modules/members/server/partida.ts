// Progreso en la nube. PUT recibe la partida del dispositivo, la mezcla con la guardada y devuelve el resultado:
// una sola ida y vuelta sincroniza, y dos dispositivos a la vez no se pisan.
// Cada miembro usa la partida de su silla. Los códigos GT- anteriores solo sirven para leer el progreso viejo:
// cualquiera puede inventar uno, así que no dejan escribir.
import { emptyDoc, isSaveDoc, merge, type SaveDoc } from '../../sync/merge.js'
import type { Kv } from './kv.js'
import { saveKey, sha256 } from './members.js'

const MAX_BYTES = 1_000_000
const CODE = /^GT-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/

const send = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
const fail = (status: number, error: string) => send({ error }, status)

export function createSaves(kv: Kv, memberOf: (req: Request) => Promise<{ id: string } | null>) {
  return async (req: Request): Promise<Response> => {
    const code = req.headers.get('x-partida')?.trim().toUpperCase()
    let key: string
    if (code) {
      if (!CODE.test(code)) return fail(400, 'Código de partida inválido.')
      if (req.method !== 'GET') return fail(405, 'Ese código solo permite leer.')
      key = `partida:${await sha256(code)}`
    } else {
      const m = await memberOf(req)
      if (!m) return fail(401, 'Entra con tu clave.')
      key = saveKey(m.id)
    }
    const stored = await kv.get<SaveDoc>(key)
    const saved = isSaveDoc(stored) ? stored : emptyDoc()
    if (req.method === 'GET') return send(saved)
    if (req.method !== 'PUT') return fail(405, 'Método no permitido.')

    const text = await req.text()
    if (text.length > MAX_BYTES) return fail(413, 'La partida es demasiado grande.')
    let incoming: unknown
    try {
      incoming = JSON.parse(text)
    } catch {
      return fail(400, 'JSON inválido.')
    }
    if (!isSaveDoc(incoming)) return fail(400, 'El documento no tiene forma de partida.')
    const merged = merge(saved, incoming)
    if (JSON.stringify(merged).length > MAX_BYTES) return fail(413, 'La partida es demasiado grande.')
    await kv.set(key, merged)
    return send(merged)
  }
}
