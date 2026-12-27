// Dibujos del manhwa: src/assets/manga/<serie>/cNN-dibujo.webp (fijo), .mp4 (toma que se ve una vez) o -loop.mp4 (bucle). Basta con añadirlos.
const files = import.meta.glob<string>('/src/assets/manga/**/*.{mp4,webp}', { query: '?url', import: 'default', eager: true })
const pad = (n: number) => String(n).padStart(2, '0')

export function artOf(comic: string, chapter: number, art: string): { video?: string; still?: string; loop: boolean } {
  // «1:nueve» reutiliza un dibujo de otro capítulo.
  const [from, name] = art.includes(':') ? art.split(':') : [chapter, art]
  const base = `/src/assets/manga/${comic}/c${pad(Number(from))}-${name}`
  const loop = files[`${base}-loop.mp4`]
  return { video: loop ?? files[`${base}.mp4`], loop: !!loop, still: files[`${base}.webp`] }
}
