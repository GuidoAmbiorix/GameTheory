import { computed, ref, watch } from 'vue'
import { db } from '@/db/database'
import { useLive } from '@/modules/shared/composables/useLive'
import { chaptersOf, NO_MARKS, parseNovel, type Marks, type Novel, type NovelIndex } from './novel'
import { setClips } from './speak'

const texts = import.meta.glob<string>('/docs/novela/*/*.txt', { query: '?raw', import: 'default' })
const indexes = import.meta.glob<NovelIndex>('/src/content/novela/*/indice.json', { import: 'default' })
const bases = import.meta.glob<Record<string, string>>('/src/content/novela/*/lemas.json', { import: 'default' })
const voices = import.meta.glob<Record<string, string>>('/src/content/novela/*/voz.json', { import: 'default' })
export const loadIndex = async (course: string): Promise<NovelIndex | undefined> => indexes[`/src/content/novela/${course}/indice.json`]?.()

/** Baja solo las novelas pedidas y las palabras explicadas hasta la última de ellas. */
export async function loadNovel(course: string, books: number[]): Promise<Novel> {
  const file = (name: string, n: number) => texts[`/docs/novela/${course}/${name}${String(n).padStart(2, '0')}.txt`]
  const upTo = Array.from({ length: Math.max(0, ...books) }, (_, i) => i + 1)
  const [files, words, forms] = await Promise.all([Promise.all([...new Set(books)].map((n) => file('', n)?.() ?? '')), Promise.all(upTo.map((n) => file('palabras-', n)?.() ?? '')), bases[`/src/content/novela/${course}/lemas.json`]?.()])
  return parseNovel(files, words, forms)
}
/** Voces grabadas de los personajes: se cargan al abrir la novela o el diccionario. */
export async function loadVoices(course: string) {
  const clips = await voices[`/src/content/novela/${course}/voz.json`]?.()
  if (clips) setClips(clips, `${import.meta.env.BASE_URL}voz/novela-${course}/`)
}

const key = (course: string) => `novela:${course}`
/** La novela de un idioma, lo que llevas leído y lo que has marcado a mano. */
export function useNovel(course: () => string, index: () => NovelIndex | undefined, done: () => Set<string> | undefined, now: () => string | undefined = () => undefined) {
  const novel = ref<Novel>()
  const failed = ref(false)
  const all = computed(() => index()?.books.flatMap((b) => b.chapters) ?? [])
  const needed = computed(() => (done() ? [...new Set(all.value.filter((c) => done()!.has(c.id) || c.id === now()).map((c) => c.novel))].join() : undefined))
  watch(needed, async (list) => {
    if (list === undefined) return
    try {
      const n = await loadNovel(course(), list.split(',').filter(Boolean).map(Number))
      if (list === needed.value) novel.value = n
    } catch {
      failed.value = !novel.value
    }
  }, { immediate: true })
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
  return { novel, all, failed, marks, read, letters, mark }
}
