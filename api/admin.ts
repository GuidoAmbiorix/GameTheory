// Panel del admin: asigna sillas y claves.
import { mesaApi } from '../src/modules/members/server/live.js'

export const GET = (req: Request) => mesaApi().admin(req)
export const POST = GET
