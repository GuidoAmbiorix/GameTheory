import { computed, ref } from 'vue'
import { db } from '@/db/database'
import { useLive } from '@/modules/shared/composables/useLive'
import { chaptersOf, NO_MARKS, parseNovel, type Marks, type Novel } from './novel'
import { setClips } from './speak'

const texts = import.meta.glob<string>('/docs/novela/*/*.txt', { query: '?raw', import: 'default' })
const voices = import.meta.glob<Record<string, string>>('/src/content/novela/*/voz.json', { import: 'default' })
const loaded = new Map<string, Promise<Novel | undefined>>()

export function loadNovel(course: string): Promise<Novel | undefined> {
  if (!loaded.has(course)) loaded.set(course, load(course).catch((e) => { loaded.delete(course); throw e }))
  return loaded.get(course)!
}
async function load(course: string) {
  const dir = `/docs/novela/${course}/`
  const parts = Object.keys(texts).filter((p) => p.startsWith(`${dir}m`)).sort()
  if (!parts.length) return undefined
  const [words, kanji, ...files] = await Promise.all([`${dir}palabras.txt`, `${dir}kanji.txt`, ...parts].map((p) => texts[p]()))
  return parseNovel(files, words, kanji)
}
/** Voces grabadas de los personajes: se cargan al abrir la novela o el diccionario. */
export async function loadVoices(course: string) {
  const clips = await voices[`/src/content/novela/${course}/voz.json`]?.()
  if (clips) setClips(clips, `${import.meta.env.BASE_URL}voz/novela-${course}/`)
}

const key = (course: string) => `novela:${course}`
/** La novela de un idioma, lo que llevas leído y lo que has marcado a mano. */
export function useNovel(course: () => string, done: () => Set<string> | undefined) {
  const novel = ref<Novel>()
  const failed = ref(false)
  loadNovel(course()).then((n) => { novel.value = n; failed.value = !n }, () => (failed.value = true))
  loadVoices(course()).catch(() => undefined)
  const marks = useLive<Marks>(async () => ({ ...NO_MARKS, ...((await db.profile.get(key(course())))?.value as Partial<Marks> | undefined) }), NO_MARKS, course)
  const read = computed(() => (novel.value ? chaptersOf(novel.value).filter((c) => done()?.has(c.id)) : []))
  /** Letras que ya dominas por el manhwa. */
  const letters = useLive(async () => {
    const pre = `${course()}:letra:`
    return new Set((await db.reviews.toArray()).filter((r) => r.box >= 2 && r.id.startsWith(pre)).map((r) => r.id.slice(pre.length)))
  }, new Set<string>(), course)
  async function mark(word: string, known: boolean) {
    const without = (l: string[]) => l.filter((w) => w !== word)
    const m = { sure: without(marks.value.sure), unsure: without(marks.value.unsure) }
    m[known ? 'sure' : 'unsure'].push(word)
    await db.profile.put({ key: key(course()), value: m, updatedAt: new Date().toISOString() })
  }
  return { novel, failed, marks, read, letters, mark }
}
