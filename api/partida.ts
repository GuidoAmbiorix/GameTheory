// Progreso de cada miembro en la nube.
import { mesaApi } from '../src/modules/members/server/live.js'

export const GET = (req: Request) => mesaApi().partida(req)
export const PUT = GET
