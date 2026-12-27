import { db } from '@/db/database'
import { setClips } from './speak'
import { EMPTY_MEMORY, type BaseCourse, type Memory, type TalkLevel, type Teacher } from './talk'

// src/content/hablar/<idioma>/profesor.json y nNN.json: cada nivel se baja solo al abrirlo.
const levels = import.meta.glob<TalkLevel>('/src/content/hablar/*/n*.json', { import: 'default' })
const teachers = import.meta.glob<Teacher>('/src/content/hablar/*/profesor.json', { import: 'default' })
// Índice de frases grabadas: solo existe donde están los audios (ver tools/voces_hablar.py). Sin él habla el dispositivo.
const voices = import.meta.glob<Record<string, string>>('/src/content/hablar/*/voz.json', { import: 'default' })
const bases = import.meta.glob<BaseCourse>('/src/content/hablar/*/base.json', { import: 'default' })
const base = (course: string) => `/src/content/hablar/${course}`
const file = (course: string, level: number) => `${base(course)}/n${String(level).padStart(2, '0')}.json`

/** Niveles del idioma que ya tienen clases de Hablar. */
export const talkLevels = (course: string) => Object.keys(levels).filter((p) => p.startsWith(`${base(course)}/`)).map((p) => Number(p.match(/n(\d+)\.json$/)![1])).sort((a, b) => a - b)
export async function loadTalks(course: string, level: number) {
  const [l, t] = [levels[file(course, level)], teachers[`${base(course)}/profesor.json`]]
  if (!l || !t) return undefined
  const [content, teacher, clips, basic] = await Promise.all([l(), t(), voices[`${base(course)}/voz.json`]?.(), bases[`${base(course)}/base.json`]?.()])
  if (clips) setClips(clips, `${import.meta.env.BASE_URL}voz/${course}/`)
  return { content: basic ? { ...content, pools: { ...content.pools, ...basic.pools } } : content, teacher, basic, recorded: !!clips }
}

const key = (course: string) => `hablar:${course}`
export async function readMemory(course: string): Promise<Memory> {
  return { ...EMPTY_MEMORY, ...((await db.profile.get(key(course)))?.value as Partial<Memory> | undefined) }
}
export const saveMemory = (course: string, m: Memory) => db.profile.put({ key: key(course), value: JSON.parse(JSON.stringify(m)), updatedAt: new Date().toISOString() })
