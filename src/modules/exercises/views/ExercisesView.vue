<script setup lang="ts">
import { computed, ref } from 'vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { db } from '@/db/database'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import ExerciseItem from '../components/ExerciseItem.vue'

const exercises = useLive(() => db.exercises.toArray(), [])
const books = useLive(() => db.books.orderBy('order').toArray(), [])
const titles = useLive(async () => new Map((await db.chapters.toArray()).map((c) => [`${c.bookSlug}#${c.number}`, c.title])), new Map<string, string>())
const bookFilter = ref('')

const withExercises = computed(() => books.value.filter((b) => exercises.value.some((e) => e.bookSlug === b.slug)))
const groups = computed(() => {
  const list = exercises.value.filter((e) => !bookFilter.value || e.bookSlug === bookFilter.value)
  const map = new Map<string, typeof list>()
  for (const e of list) map.set(`${e.bookSlug}#${e.chapter}`, [...(map.get(`${e.bookSlug}#${e.chapter}`) ?? []), e])
  const order = new Map(books.value.map((b, i) => [b.slug, i]))
  return [...map.entries()]
    .map(([k, items]) => {
      const [slug, ch] = k.split('#')
      return { key: k, slug, chapter: Number(ch), book: books.value.find((b) => b.slug === slug), title: titles.value.get(k) ?? '', items }
    })
    .sort((a, b) => (order.get(a.slug) ?? 0) - (order.get(b.slug) ?? 0) || a.chapter - b.chapter)
})
</script>

<template>
  <div class="flex flex-col gap-8">
    <PageHeader
      eyebrow="Práctica"
      title="Ejercicios resueltos"
      lede="Ejercicios de los libros de texto con su solución explicada paso a paso. Intenta pensar la respuesta antes de abrir la solución."
    />
    <div class="flex flex-wrap items-center gap-3">
      <label for="ex-book" class="text-[15px] font-semibold">Libro</label>
      <select id="ex-book" v-model="bookFilter" class="field max-w-sm">
        <option value="">Todos</option>
        <option v-for="b in withExercises" :key="b.slug" :value="b.slug">{{ b.title }}</option>
      </select>
      <span class="font-mono text-sm text-muted">{{ groups.reduce((a, g) => a + g.items.length, 0) }} ejercicios</span>
    </div>
    <p v-if="!exercises.length" class="card text-muted">Los ejercicios aparecen cuando se cargan los libros de texto del nivel 2 (Osborne y Bonanno).</p>
    <section v-for="g in groups" :key="g.key" class="flex flex-col gap-3">
      <RouterLink :to="`/libro/${g.slug}/${g.chapter}`" class="flex flex-col gap-0.5 hover:underline">
        <span class="eyebrow">{{ g.book?.title }} · Capítulo {{ g.chapter }}</span>
        <span class="font-display text-lg font-bold">{{ g.title }}</span>
      </RouterLink>
      <ExerciseItem v-for="(e, i) in g.items" :key="e.id" :exercise="e" :index="i" />
    </section>
  </div>
</template>
