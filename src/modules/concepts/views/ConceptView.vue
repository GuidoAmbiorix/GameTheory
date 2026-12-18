<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useLive } from '@/modules/shared/composables/useLive'
import { db } from '@/db/database'
import ChapterNotes from '@/modules/notes/components/ChapterNotes.vue'
import { chipBg, levelColor } from '@/modules/shared/colors'

const route = useRoute()
const slug = computed(() => String(route.params.slug))
const concept = useLive(() => db.concepts.get(slug.value), undefined, () => slug.value)

/** Apariciones agrupadas por libro, en el orden de la especialización. */
const appearances = useLive(
  async () => {
    const links = await db.conceptLinks.where('conceptSlug').equals(slug.value).toArray()
    const books = await db.books.orderBy('order').toArray()
    const chapters = await db.chapters.bulkGet(links.map((l) => [l.bookSlug, l.chapter] as [string, number]))
    return books
      .map((b) => ({
        book: b,
        chapters: chapters
          .filter((c) => c && c.bookSlug === b.slug)
          .map((c) => ({ number: c!.number, title: c!.title, centralIdea: c!.centralIdea }))
          .sort((a, b) => a.number - b.number),
      }))
      .filter((g) => g.chapters.length)
  },
  [],
  () => slug.value,
)
const total = computed(() => appearances.value.reduce((a, g) => a + g.chapters.length, 0))
</script>

<template>
  <div v-if="concept" class="flex flex-col gap-10">
    <header class="flex flex-col gap-4">
      <RouterLink to="/conceptos" class="eyebrow hover:underline">Conceptos</RouterLink>
      <h1 class="text-[clamp(28px,5vw,46px)] font-extrabold tracking-tight">{{ concept.term }}</h1>
      <p v-if="concept.english" class="font-mono text-muted">{{ concept.english }}</p>
      <div class="rounded-2xl bg-ink p-6 text-bg"><p class="text-[18px]">{{ concept.definition }}</p></div>
    </header>

    <section class="flex flex-col gap-4">
      <h2 class="text-2xl font-bold">Dónde aparece</h2>
      <p class="text-muted">{{ total }} capítulos en {{ appearances.length }} libros. Leerlos en este orden te muestra cómo evoluciona la idea a lo largo de la especialización.</p>
      <div v-for="g in appearances" :key="g.book.slug" class="flex flex-col gap-2">
        <h3 class="flex items-center gap-2.5 text-lg font-bold">
          <span class="chip h-8 w-8 text-sm" :class="chipBg[levelColor(g.book.level)]">{{ g.book.level }}</span>{{ g.book.title }}
        </h3>
        <RouterLink
          v-for="c in g.chapters"
          :key="c.number"
          :to="`/libro/${g.book.slug}/${c.number}`"
          class="card flex flex-col gap-1 !p-4 transition hover:border-violet"
        >
          <span class="font-mono text-xs text-muted">{{ c.number === 0 ? 'Introducción' : `Capítulo ${c.number}` }}</span>
          <span class="font-bold">{{ c.title }}</span>
          <span class="text-[15px] text-muted">{{ c.centralIdea }}</span>
        </RouterLink>
      </div>
      <p v-if="!appearances.length" class="text-muted">Este concepto todavía no aparece en los libros cargados.</p>
    </section>

    <section class="flex flex-col gap-4">
      <h2 class="text-2xl font-bold">Tus notas sobre este concepto</h2>
      <ChapterNotes :concept-slug="slug" />
    </section>
  </div>
</template>
