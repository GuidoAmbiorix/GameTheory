<script setup lang="ts">
import { computed } from 'vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { booksProgress } from '@/db/queries'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import { PATHS } from '@/modules/specialties/paths'
import { SPECIALTIES } from '@/modules/specialties/specialties'
import BookTile from '../components/BookTile.vue'

const progress = useLive(booksProgress, [])
const groups = computed(() =>
  SPECIALTIES.filter((s) => !s.courses).map((s) => {
    const planned = new Set([...s.books, ...(s.applied ?? []), ...(PATHS[s.id] ?? []).flatMap((l) => l.readings.map((r) => r.book))])
    return { ...s, items: [...planned].map((slug) => ({ slug, info: progress.value.find((p) => p.book.slug === slug) })) }
  }),
)
const totalBooks = computed(() => groups.value.reduce((n, g) => n + g.items.length, 0))
const written = computed(() => progress.value.length)
</script>

<template>
  <div class="flex flex-col gap-10">
    <PageHeader eyebrow="Biblioteca" :title="`Los ${totalBooks} libros`" lede="Cada libro resumido capítulo por capítulo, con ideas, ejemplos en tu vida, lecciones y conceptos enlazados.">
      <p v-if="written && written < totalBooks" class="text-muted">{{ written }} listos para leer; los demás están en preparación.</p>
    </PageHeader>
    <section v-for="g in groups" :key="g.id" class="flex flex-col gap-3">
      <h2 class="text-xl font-bold">{{ g.name }}</h2>
      <div class="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))]">
        <BookTile v-for="b in g.items" :key="b.slug" :slug="b.slug" :progress="b.info" detailed />
      </div>
    </section>
  </div>
</template>
