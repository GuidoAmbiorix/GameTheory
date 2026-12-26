// Contrato entre el navegador y el servidor.
export const SEAT_COUNT = 10

export type SeatStatus = 'active' | 'suspended'

/** Lo que ve cualquier miembro. */
export interface TableSeat {
  seat: number
  name: string
}

export interface Me extends TableSeat {
  id: string
}

export interface TableView {
  me: Me
  seats: TableSeat[]
}

/** Compromiso de una persona con la mesa: días de estudio prometidos y cumplidos esa semana. */
export interface TeamRow extends TableSeat {
  promise: number
  days: number
}
/** Semanas identificadas por su lunes (AAAA-MM-DD). */
export interface TeamView {
  weeks: { week: string; rows: TeamRow[] }[]
}

/** Lo que ve el admin. */
export interface AdminSeat extends Me {
  status: SeatStatus
  createdAt: string
  lastSeen: string | null
}

export interface Departed {
  id: string
  name: string
  leftAt: string
}

export interface AdminView {
  seats: AdminSeat[]
  departed: Departed[]
}

export type AdminAction =
  | { action: 'login'; code: string }
  | { action: 'logout' }
  | { action: 'assign'; seat: number; name: string; returning?: string }
  | { action: 'rename'; seat: number; name: string }
  | { action: 'move'; seat: number; to: number }
  | { action: 'vacate' | 'newKey' | 'suspend' | 'resume'; seat: number }

/** `key` solo viene al crear una clave: no se puede volver a consultar. */
export type AdminResult = AdminView & { key?: string }
