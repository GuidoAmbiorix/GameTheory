<script setup lang="ts">
import { computed } from 'vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { booksProgress, getCurriculum } from '@/db/queries'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import BookTile from '../components/BookTile.vue'

const progress = useLive(booksProgress, [])
const curriculum = useLive(getCurriculum, null)
const totalBooks = computed(() => (curriculum.value?.levels ?? []).reduce((n, l) => n + l.books.length, 0))
const groups = computed(() =>
  (curriculum.value?.levels ?? []).map((l) => ({ level: l, books: l.books.map((slug) => ({ slug, info: progress.value.find((p) => p.book.slug === slug) })) })),
)
</script>

<template>
  <div class="flex flex-col gap-10">
    <PageHeader eyebrow="Biblioteca" :title="`Los ${totalBooks} libros`" lede="Cada libro resumido capítulo por capítulo, con ideas, ejemplos en tu vida, lecciones y conceptos enlazados." />
    <section v-for="g in groups" :key="g.level.level" class="flex flex-col gap-3">
      <h2 class="text-xl font-bold">Nivel {{ g.level.level }} · {{ g.level.title }}</h2>
      <div class="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))]">
        <BookTile v-for="b in g.books" :key="b.slug" :slug="b.slug" :progress="b.info" detailed />
      </div>
    </section>
  </div>
</template>
