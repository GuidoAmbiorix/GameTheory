<script setup lang="ts">
import { computed } from 'vue'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import ProgressBar from '@/modules/shared/components/ProgressBar.vue'
import { SPECIALTIES } from '../specialties'
import { PATH_LEVELS } from '../paths'
import { courses, loadCourses } from '@/modules/languages/courses'
import { isDone, usePaths } from '../usePath'

const { levels, ready } = usePaths()
loadCourses().catch((e) => console.error('[idiomas]', e))
const rows = computed(() =>
  SPECIALTIES.map((s) => {
    const ls = levels(s.id)
    const books = new Set([...ls.flatMap((l) => l.readings.map((r) => r.book)), ...(s.applied ?? [])]).size
    const done = ls.filter(isDone).length
    const next = ls.find((l) => !isDone(l) && l.total > l.read)
    return { ...s, count: books, done, next }
  }),
)
</script>

<template>
  <div class="flex flex-col gap-8">
    <PageHeader title="Especializaciones" :lede="`Cada una es una ruta de ${PATH_LEVELS} niveles, con sus lecturas y una prueba práctica al final de cada nivel. Empieza por la que más te haga falta.`" />
    <ul v-if="ready" class="grid gap-3 md:grid-cols-2">
      <li v-for="s in rows" :key="s.id">
        <RouterLink :to="`/especializacion/${s.id}`" class="card group flex h-full gap-4 !p-5 transition hover:border-teal">
          <svg width="34" height="34" viewBox="0 0 24 24" class="mt-1 flex-none text-teal" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path :d="s.icon" /></svg>
          <span class="flex min-w-0 flex-1 flex-col gap-2">
            <span class="font-display text-[23px] font-semibold leading-tight group-hover:text-teal">{{ s.name }}</span>
            <span class="text-[15.5px] text-muted">{{ s.trains }}</span>
            <span v-if="s.courses" class="mt-auto pt-2 text-[15px]">{{ courses.map((c) => c.name).join(', ') }}</span>
            <template v-else>
            <span class="mt-auto pt-2"><ProgressBar :pct="(s.done / PATH_LEVELS) * 100" /></span>
            <span class="text-[14px] text-muted">{{ s.done }} de {{ PATH_LEVELS }} niveles, {{ s.count }} libros</span>
            <span v-if="s.next" class="text-[15px]">Sigue: nivel {{ s.next.n }}, {{ s.next.title }}</span>
            </template>
          </span>
        </RouterLink>
      </li>
    </ul>
  </div>
</template>
