// Cálculos puros del lector. El texto se reparte en columnas CSS del ancho de una página;
// cada columna es una página y un pliego muestra una (móvil) o dos (escritorio).

/** Caracteres de una página estándar, para que la experiencia no dependa del tamaño de pantalla. */
export const CHARS_PER_PAGE = 1500

export function pageCount(scrollWidth: number, colWidth: number, gap: number): number {
  if (colWidth <= 0) return 1
  return Math.max(1, Math.round((scrollWidth + gap) / (colWidth + gap)))
}

export const spreadStart = (page: number, perSpread: number) => page - (page % perSpread)

/** Proporción leída al estar en `page` (0..1). Un capítulo de una sola página se considera leído entero. */
export const ratioOf = (page: number, total: number) => (total <= 1 ? 1 : page / (total - 1))

export const pageFromRatio = (ratio: number, total: number) =>
  Math.min(total - 1, Math.max(0, Math.round(ratio * (total - 1))))

/** Texto del contador. `first` y `last` empiezan en 0: en un pliego se ven dos páginas. */
export const pageLabel = (first: number, last: number, total: number) =>
  last > first ? `Páginas ${first + 1} y ${last + 1} de ${total}` : `Página ${first + 1} de ${total}`

/** Avance que se muestra: 0 al abrir y 100 al llegar al final, aunque el pliego enseñe dos páginas. */
export const shownPct = (first: number, last: number, total: number) => (last >= total - 1 ? 100 : Math.round(ratioOf(first, total) * 100))

export const pagesEquivalent = (chars: number) => Math.max(1, Math.ceil(chars / CHARS_PER_PAGE))
