import type { Color } from '@/content/schema'

// Clases completas (Tailwind no detecta nombres armados en tiempo de ejecución).
export const COLORS: Color[] = ['red', 'teal', 'gold', 'violet']
export const colorAt = (i: number): Color => COLORS[i % COLORS.length]
export const chipBg: Record<Color, string> = { red: 'bg-red text-bg', teal: 'bg-teal text-bg', gold: 'bg-gold text-bg', violet: 'bg-violet text-bg' }
export const softBg: Record<Color, string> = { red: 'bg-red-soft', teal: 'bg-teal-soft', gold: 'bg-gold-soft', violet: 'bg-violet-soft' }
export const textColor: Record<Color, string> = { red: 'text-red', teal: 'text-teal', gold: 'text-gold', violet: 'text-violet' }
export const borderColor: Record<Color, string> = { red: 'border-red', teal: 'border-teal', gold: 'border-gold', violet: 'border-violet' }
export const levelColor = (level: number): Color => colorAt(level - 1)
