// Entrada de los miembros y quién está en la mesa.
import { mesaApi } from '../src/modules/members/server/live.js'

export const GET = (req: Request) => mesaApi().mesa(req)
export const POST = GET
export const DELETE = GET
