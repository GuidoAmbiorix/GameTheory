import type { Beat } from '@/content/schema'

export type Partner = 'él' | 'ella'

/** Resuelve las variantes `{él|ella}` según con quién se imagina la escena. */
export const nameFor = (text: string, partner: Partner) => text.replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, m: string, f: string) => (partner === 'él' ? m : f))

/** Al decidir, lo elegido se vive antes de seguir con el resto. */
export const choose = (rest: Beat[], option: { beats: Beat[] }): Beat[] => [...option.beats, ...rest]

/** Pasos que faltan por el camino más corto: mide cuánto sube la tensión. */
export const remaining = (beats: Beat[]): number =>
  beats.reduce((n, b) => n + (typeof b === 'object' && 'options' in b ? 1 + Math.min(...b.options.map((o) => remaining(o.beats))) : 1), 0)

/** Tiempo de lectura de una frase cuando se mantiene el dedo. */
export const readingMs = (text: string) => Math.min(6500, 1100 + text.length * 48)

/** Cuánto dura cada palabra del tramo final: empieza con calma y se acelera, sin llegar a parpadear. */
export const rushMs = (i: number, total: number) => Math.round(900 - 580 * (total < 2 ? 1 : i / (total - 1)))
