// Misión semanal de la mesa: qué prometió cada uno y cuánto lleva.
import { mesaApi } from '../src/modules/members/server/live.js'

export const GET = (req: Request) => mesaApi().equipo(req)
export const POST = GET
