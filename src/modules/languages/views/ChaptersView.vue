<script setup lang="ts">
import { computed, ref } from 'vue'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import { levelOf } from '../novel'
import { useCourse } from '../useCourse'

// Todo lo que hay para leer, un tema a la vez y abierto por donde vas.
const { id, course, missing, state } = useCourse()
const tab = ref<'novela' | 'manhwa'>('novela')
const done = computed(() => state.value?.done ?? new Set<string>())
const groups = computed(() => {
  const c = course.value
  const books = c?.novel?.books ?? []
  const chapters = c?.comic?.chapters ?? []
  return tab.value === 'novela' && books.length
    ? [...new Set(books.map((b) => b.world))].map((title) => ({ title, level: levelOf(books.find((b) => b.world === title)!.n).name, rows: books.filter((b) => b.world === title).map((b) => ({ title: `${b.n}. ${b.title}`, steps: b.chapters.map((x, i) => ({ id: x.id, n: i + 1, title: x.title, to: `/idiomas/${id.value}/novela/${x.id}` })) })) }))
    : [...new Set(chapters.map((x) => x.arc))].map((title) => ({ title, level: '', rows: [{ title: '', steps: chapters.filter((x) => x.arc === title).map((x) => ({ id: x.id, n: x.n, title: x.title, to: `/idiomas/${id.value}/manhwa/${x.id}` })) }] }))
})
const steps = (g: (typeof groups.value)[number]) => g.rows.flatMap((r) => r.steps)
const current = computed(() => groups.value.find((g) => steps(g).some((s) => !done.value.has(s.id))) ?? groups.value[0])
</script>

<template>
  <div v-if="course && state" class="flex flex-col gap-5">
    <PageHeader title="Capítulos"><RouterLink :to="`/idiomas/${id}`" class="order-first self-start text-[15px] text-teal underline underline-offset-4">{{ course.name }}</RouterLink></PageHeader>
    <div v-if="course.novel && course.comic" class="flex gap-2" role="tablist" aria-label="Qué leer">
      <button v-for="t in (['novela', 'manhwa'] as const)" :key="t" type="button" role="tab" :aria-selected="tab === t" class="min-h-11 rounded-full border px-5 capitalize" :class="tab === t ? 'border-teal bg-teal font-semibold text-bg' : 'border-line'" @click="tab = t">{{ t }}</button>
    </div>
    <details v-for="g in groups" :key="`${tab}-${g.title}`" class="border-t border-line" :open="g === current">
      <summary class="flex min-h-14 cursor-pointer items-center justify-between gap-3 py-2"><span class="flex flex-col"><span v-if="g.level" class="text-[15px] text-muted">Nivel {{ g.level }}</span><span class="font-display text-xl font-semibold">{{ g.title }}</span></span><span class="ml-auto shrink-0 text-muted">{{ steps(g).filter((s) => done.has(s.id)).length }} de {{ steps(g).length }}</span><span class="text-xl text-muted" aria-hidden="true">+</span></summary>
      <div v-for="r in g.rows" :key="r.title" class="flex flex-col gap-2 pb-5">
        <p v-if="r.title">{{ r.title }}</p>
        <div class="flex flex-wrap gap-2">
          <RouterLink v-for="s in r.steps" :key="s.id" :to="s.to" class="grid h-11 min-w-11 place-items-center rounded-full border px-3 tabular-nums" :class="done.has(s.id) ? 'border-teal text-teal' : s.id === state.nextNovel?.id || s.id === state.nextChapter?.id ? 'border-teal bg-teal font-semibold text-bg' : 'border-line'" :aria-label="`${s.n}, ${s.title}${done.has(s.id) ? ', leído' : ''}`" :title="s.title">{{ s.n }}</RouterLink>
        </div>
      </div>
    </details>
  </div>
  <div v-else-if="missing" class="flex flex-col items-start gap-4"><PageHeader title="Ese idioma no está disponible" /><RouterLink to="/especializacion/idiomas" class="btn-ghost">Ver los idiomas</RouterLink></div>
  <p v-else class="text-muted">Abriendo…</p>
</template>
