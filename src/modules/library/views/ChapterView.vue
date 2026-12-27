<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useBigReader } from '@/modules/reader/useBigReader'
import { IconBookmark, IconBookmarkFilled, IconCircle, IconCircleCheckFilled, IconArrowLeft, IconArrowRight } from '@tabler/icons-vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { db } from '@/db/database'
import { getChapter, getReadingPos, listChapters, missionsOf, saveReadingPos, toggleBookmark, toggleMission, toggleRead } from '@/db/queries'
import BookReader from '@/modules/reader/BookReader.vue'
import ExerciseItem from '@/modules/exercises/components/ExerciseItem.vue'
import ChapterNotes from '@/modules/notes/components/ChapterNotes.vue'
import RetiredBook from '../components/RetiredBook.vue'
import { catalog } from '@/content/catalog'

const route = useRoute()
const { big, toggle: toggleBig } = useBigReader()
const slug = computed(() => String(route.params.slug))
const n = computed(() => Number(route.params.chapter))
const deps = () => [slug.value, n.value]

const book = useLive(() => db.books.get(slug.value), undefined, deps)
const chapter = useLive(() => getChapter(slug.value, n.value), undefined, deps)
const chapters = useLive(() => listChapters(slug.value), [], deps)
const isRead = useLive(async () => !!(await db.progress.get([slug.value, n.value])), false, deps)
const missions = useLive(() => missionsOf(slug.value, n.value), new Set<number>(), deps)
const bookmarked = useLive(async () => !!(await db.bookmarks.where('route').equals(route.path).first()), false, () => route.path)
const terms = useLive(async () => (chapter.value ? (await db.concepts.bulkGet(chapter.value.keyTerms)).filter((c) => !!c) : []), [], () => chapter.value)

// Posición guardada: se lee una vez por capítulo, antes de montar el lector.
const startRatio = ref<number | null>(null)
watch(deps, async () => {
  startRatio.value = null
  startRatio.value = (await getReadingPos(slug.value, n.value))?.ratio ?? 0
}, { immediate: true })

const idx = computed(() => chapters.value.findIndex((c) => c.number === n.value))
const prev = computed(() => (idx.value > 0 ? chapters.value[idx.value - 1] : undefined))
const next = computed(() => (idx.value >= 0 && idx.value < chapters.value.length - 1 ? chapters.value[idx.value + 1] : undefined))
const label = (num: number) => (num === 0 ? 'Introducción' : `${chapter.value?.applied ? 'Nivel' : 'Capítulo'} ${num}`)

function bookmark() {
  if (chapter.value && book.value) toggleBookmark(route.path, `${book.value.title} · ${label(n.value)}: ${chapter.value.title}`)
}
function onPosition(ratio: number, seen: number, pagesEq: number) {
  saveReadingPos(slug.value, n.value, ratio, seen, pagesEq)
}
function onEnd() {
  if (!isRead.value) toggleRead(slug.value, n.value, true)
}
function onMission(idea: number, done: boolean) {
  if (book.value) toggleMission({ bookSlug: slug.value, chapter: n.value, idea, level: book.value.level }, done)
}
</script>

<template>
  <article v-if="chapter && book" class="flex flex-col gap-4">
    <header class="flex flex-wrap items-center gap-x-3 gap-y-2">
      <RouterLink :to="`/libro/${slug}`" class="eyebrow min-w-0 truncate hover:underline">{{ book.title }} · {{ label(chapter.number) }}</RouterLink>
      <div class="ml-auto flex gap-2">
        <button class="btn-ghost !px-3 !py-1.5 text-[13px]" :class="isRead ? '!border-teal/60 !text-teal' : ''" :aria-pressed="isRead" @click="toggleRead(slug, n, !isRead)">
          <IconCircleCheckFilled v-if="isRead" :size="16" /><IconCircle v-else :size="16" />
          <span class="hidden sm:inline">{{ isRead ? 'Leído' : 'Marcar leído' }}</span>
        </button>
        <button class="btn-ghost !px-3 !py-1.5 text-[13px]" :aria-pressed="bookmarked" aria-label="Marcador" @click="bookmark">
          <IconBookmarkFilled v-if="bookmarked" :size="16" class="text-gold" /><IconBookmark v-else :size="16" />
        </button>
      </div>
    </header>

    <!-- En grande, el libro cubre toda la pantalla y sigue así al cambiar de capítulo. -->
    <Teleport to="body" :disabled="!big">
    <div :class="big ? 'big-reader fixed inset-0 z-[55] bg-bg' : ''" :role="big ? 'dialog' : undefined" :aria-modal="big || undefined" :aria-label="big ? 'Lectura en grande' : undefined">
    <BookReader
      v-if="startRatio !== null"
      :key="`${slug}#${n}`"
      :book-title="book.title"
      :chapter="chapter"
      :label="label(chapter.number)"
      :terms="terms as any"
      :missions="missions"
      :start-ratio="startRatio"
      :big="big"
      @toggle-big="toggleBig"
      @position="onPosition"
      @end="onEnd"
      @mission="onMission"
    >
      <template #end>
        <RouterLink v-if="next" :to="`/libro/${slug}/${next.number}`" class="end-link">{{ label(next.number) }}: {{ next.title }} →</RouterLink>
        <RouterLink v-else :to="`/libro/${slug}`" class="end-link">Volver al libro →</RouterLink>
      </template>
    </BookReader>
    </div>
    </Teleport>

    <nav class="flex flex-wrap items-center justify-between gap-3" aria-label="Navegación entre capítulos">
      <RouterLink v-if="prev" :to="`/libro/${slug}/${prev.number}`" class="btn-ghost text-[14px]"><IconArrowLeft :size="16" /> {{ label(prev.number) }}</RouterLink>
      <span v-else></span>
      <RouterLink v-if="next" :to="`/libro/${slug}/${next.number}`" class="btn-ghost text-[14px]">{{ label(next.number) }} <IconArrowRight :size="16" /></RouterLink>
    </nav>

    <details v-if="chapter.exercises.length" class="card group">
      <summary class="cursor-pointer list-none font-bold">Ejercicios resueltos ({{ chapter.exercises.length }})</summary>
      <div class="mt-4 flex flex-col gap-4">
        <ExerciseItem v-for="(e, i) in chapter.exercises" :key="e.id" :exercise="e" :index="i" />
      </div>
    </details>

    <details class="card">
      <summary class="cursor-pointer list-none font-bold">Tus notas del capítulo</summary>
      <div class="mt-4"><ChapterNotes :book-slug="slug" :chapter="n" /></div>
    </details>
  </article>
  <RetiredBook v-else-if="!catalog[slug]" :slug="slug" />
  <p v-else class="font-mono text-[13px] text-teal">abriendo el libro…</p>
</template>

<style scoped>
.big-reader {
  padding: max(12px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left));
}
.end-link {
  display: inline-block;
  font-family: 'Instrument Sans', sans-serif;
  font-size: 0.75em;
  font-weight: 700;
  padding: 0.6em 1em;
  border-radius: 6px;
  border: 1.5px solid rgb(var(--gt-teal));
  color: rgb(var(--gt-teal));
}
</style>
