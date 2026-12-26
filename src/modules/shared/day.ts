// Días del calendario local como texto AAAA-MM-DD: se comparan y ordenan como texto.
export const dayOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Mediodía local: así el cambio de hora nunca salta de día. */
export const dateOf = (day: string) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d, 12)
}
export const addDays = (day: string, n: number) => {
  const d = dateOf(day)
  d.setDate(d.getDate() + n)
  return dayOf(d)
}
export const daysBetween = (a: string, b: string) => Math.round((dateOf(b).getTime() - dateOf(a).getTime()) / 86_400_000)
export const weekdayOf = (day: string) => dateOf(day).getDay()
/** Lunes de la semana de ese día. */
export const mondayOf = (day: string) => addDays(day, -((weekdayOf(day) + 6) % 7))
export const longDay = (day: string) => dateOf(day).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })
export const shortDate = (day: string) => dateOf(day).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })
export const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && dayOf(dateOf(s)) === s
