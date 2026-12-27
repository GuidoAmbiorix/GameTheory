import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { db } from '@/db/database'
import { getCurriculum } from '@/db/queries'
import { retired } from '@/content/retired'
import { useLive } from '@/modules/shared/composables/useLive'
import { computeCharacter, type Character } from '@/modules/rpg/rules'

export interface Toast {
  id: number
  title: string
  text: string
}

async function loadCharacter(): Promise<Character> {
  const [books, curriculum, read, positions, missions, games, reviews, blocks] = await Promise.all([
    db.books.toArray(),
    getCurriculum(),
    db.progress.toArray(),
    db.readingPos.toArray(),
    db.missions.toArray(),
    db.gameRecords.toArray(),
    db.reviews.toArray(),
    db.eventDone.toArray(),
  ])
  return computeCharacter({
    // Los retirados cuentan: quien terminó uno no pierde la experiencia que ganó.
    books: [...books.map((b) => ({ slug: b.slug, level: b.level, chapterCount: b.chapterCount })), ...Object.entries(retired).map(([slug, r]) => ({ slug, level: 0, chapterCount: r.chapters }))],
    levels: (curriculum?.levels ?? []).map((l) => ({ level: l.level, title: l.title, outcomes: l.outcomes, books: l.books })),
    read,
    positions,
    missions,
    games,
    study: [...reviews, ...blocks].map((x) => x.at),
  })
}

const EMPTY: Character = computeCharacter({ books: [], levels: [], read: [], positions: [], missions: [] })

export const useCharacterStore = defineStore('character', () => {
  const character = useLive(loadCharacter, EMPTY)
  const name = useLive(async () => ((await db.profile.get('name'))?.value as string | undefined) ?? 'Jugador 1', 'Jugador 1')
  const toasts = ref<Toast[]>([])
  let ready = false
  let seq = 0

  function toast(title: string, text: string) {
    const t = { id: ++seq, title, text }
    toasts.value.push(t)
    setTimeout(() => (toasts.value = toasts.value.filter((x) => x.id !== t.id)), 4500)
  }

  async function setName(v: string) {
    const value = v.trim().slice(0, 32) || 'Jugador 1'
    await db.profile.put({ key: 'name', value, updatedAt: new Date().toISOString() })
  }

  // Avisos al subir de nivel o ganar una estrella. Se compara con lo último visto, guardado en el perfil.
  watch(character, async (c) => {
    if (c === EMPTY) return
    const seen = (await db.profile.get('seen'))?.value as { level: number; stars: Record<number, number> } | undefined
    const stars = Object.fromEntries(c.branches.map((b) => [b.level, b.stars]))
    if (seen && ready) {
      if (c.level > seen.level) toast(`¡Nivel ${c.level}!`, `Ahora eres ${c.title}.`)
      for (const b of c.branches) {
        if (b.stars > (seen.stars[b.level] ?? 0)) toast(`${'★'.repeat(b.stars)} ${b.title}`, 'Nueva estrella en tu árbol de habilidades.')
      }
    }
    ready = true
    if (!seen || seen.level !== c.level || JSON.stringify(seen.stars) !== JSON.stringify(stars)) {
      await db.profile.put({ key: 'seen', value: { level: c.level, stars }, updatedAt: new Date().toISOString() })
    }
  })

  return { character, name, toasts, setName }
})
