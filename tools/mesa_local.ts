// Sirve /api en tu computadora, con los datos en un archivo local. En Vercel se usan las funciones de api/ y Redis.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { loadEnv, type Connect, type Plugin } from 'vite'
import { createApi } from '../src/modules/members/server/http'
import { memoryKv } from '../src/modules/members/server/kv'

const FILE = 'mesa-datos.local'

function start(root: string) {
  const file = process.env.MESA_FILE ?? `${root}/${FILE}`
  const kv = memoryKv(Date.now, existsSync(file) ? readFileSync(file, 'utf8') : undefined, (json) => writeFileSync(file, json))

  return async (req: IncomingMessage, res: ServerResponse, next: Connect.NextFunction) => {
    const name = /^\/api\/(mesa|admin|partida|equipo)(?:\?|$)/.exec(req.url ?? '')?.[1] as 'mesa' | 'admin' | 'partida' | 'equipo' | undefined
    if (!name) return next()
    try {
      const chunks: Buffer[] = []
      for await (const c of req) chunks.push(c as Buffer)
      const headers = Object.entries(req.headers).filter(([k]) => k !== 'x-real-ip').map(([k, v]) => [k, String(v)] as [string, string])
      const request = new Request(`http://localhost${req.url}`, { method: req.method, headers, ...(chunks.length ? { body: Buffer.concat(chunks) } : {}) })
      // Se lee en cada petición: al crear el código no hace falta reiniciar.
      const out = await createApi(kv, loadEnv('', root, 'ADMIN_').ADMIN_CODE_HASH)[name](request)
      res.writeHead(out.status, Object.fromEntries(out.headers))
      res.end(await out.text())
    } catch (e) {
      next(e)
    }
  }
}

export const mesaLocal = (): Plugin => ({
  name: 'mesa-local',
  configureServer: (s) => void s.middlewares.use(start(s.config.root)),
  configurePreviewServer: (s) => void s.middlewares.use(start(s.config.root)),
})
