// Partida en la nube. PUT recibe la partida del dispositivo, la mezcla con la guardada y devuelve el resultado:
// una sola ida y vuelta sincroniza, y dos dispositivos a la vez no se pisan.
// El código de partida viaja en una cabecera y en Redis solo se guarda su huella SHA-256.
import { Redis } from '@upstash/redis'
import { emptyDoc, isSaveDoc, merge, type SaveDoc } from '../src/modules/sync/merge.js'

const MAX_BYTES = 1_000_000
const CODE = /^GT-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/

const redis = new Redis({
  url: process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL ?? '',
  token: process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN ?? '',
})

async function keyFor(code: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code))
  return 'partida:' + [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

const fail = (status: number, message: string) => Response.json({ error: message }, { status, headers: { 'cache-control': 'no-store' } })

function codeOf(req: Request) {
  const code = (req.headers.get('x-partida') ?? '').trim().toUpperCase()
  return CODE.test(code) ? code : null
}

export async function GET(req: Request) {
  const code = codeOf(req)
  if (!code) return fail(400, 'Código de partida inválido.')
  const saved = await redis.get<SaveDoc>(await keyFor(code))
  return Response.json(isSaveDoc(saved) ? saved : emptyDoc(), { headers: { 'cache-control': 'no-store' } })
}

export async function PUT(req: Request) {
  const code = codeOf(req)
  if (!code) return fail(400, 'Código de partida inválido.')
  const text = await req.text()
  if (text.length > MAX_BYTES) return fail(413, 'La partida es demasiado grande.')
  let incoming: unknown
  try {
    incoming = JSON.parse(text)
  } catch {
    return fail(400, 'JSON inválido.')
  }
  if (!isSaveDoc(incoming)) return fail(400, 'El documento no tiene forma de partida.')

  const key = await keyFor(code)
  const saved = await redis.get<SaveDoc>(key)
  const merged = isSaveDoc(saved) ? merge(saved, incoming) : merge(emptyDoc(), incoming)
  if (JSON.stringify(merged).length > MAX_BYTES) return fail(413, 'La partida es demasiado grande.')
  await redis.set(key, merged)
  return Response.json(merged, { headers: { 'cache-control': 'no-store' } })
}
