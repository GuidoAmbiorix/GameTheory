/** Minúsculas y sin acentos, para comparar texto en español sin importar tildes. */
export const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
