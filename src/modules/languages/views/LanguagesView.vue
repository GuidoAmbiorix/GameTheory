<script setup lang="ts">
import { onMounted } from 'vue'
import { useLive } from '@/modules/shared/composables/useLive'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import ProgressBar from '@/modules/shared/components/ProgressBar.vue'
import { courses, courseState, loadCourses, type CourseState } from '../courses'

onMounted(loadCourses)
const states = useLive<CourseState[]>(() => Promise.all(courses.value.map((c) => courseState(c))), [], () => courses.value)
const method = [
  ['Repite', 'Rei te dice pocas frases y las repites en voz alta hasta que salgan.'],
  ['Conversa', 'Contestas y preguntas con lo que ya sabes, todo el tiempo que quieras.'],
  ['Lee', 'La novela y el manhwa te enseñan las letras y las palabras dentro de la historia. Cuando una ya es tuya, pierde la traducción.'],
]
</script>

<template>
  <div class="flex flex-col gap-10">
    <PageHeader title="Idiomas" lede="Se aprende hablando y leyendo una historia: conversas desde el primer día y las letras llegan solas." />
    <section class="flex flex-col gap-3">
      <h2 class="text-[26px]">Elige un idioma</h2>
      <div class="grid gap-3 md:grid-cols-2">
        <RouterLink v-for="s in states" :key="s.course.id" :to="`/idiomas/${s.course.id}`" class="card group flex flex-col gap-3 !p-5 transition hover:border-teal">
          <span class="flex items-baseline justify-between gap-3"><span class="font-display text-[26px] font-semibold group-hover:text-teal">{{ s.course.name }}</span><span :lang="s.course.voice" class="text-xl text-muted">{{ s.course.native }}</span></span>
          <span class="text-muted">{{ s.course.intro }}</span>
          <ProgressBar :pct="Math.round((s.read / s.total) * 100)" />
          <span class="text-[15px]">{{ s.read }} de {{ s.total }} clases y capítulos<template v-if="s.nextClass ?? s.nextNovel ?? s.nextChapter">. Sigue: {{ (s.nextClass ?? s.nextNovel ?? s.nextChapter)!.title }}</template></span>
        </RouterLink>
      </div>
    </section>
    <section class="flex flex-col gap-3">
      <h2 class="text-[26px]">Cómo se aprende aquí</h2>
      <ol class="flex flex-col">
        <li v-for="([name, text], i) in method" :key="name" class="grid gap-x-4 border-t border-line py-3 [grid-template-columns:28px_minmax(0,1fr)] sm:[grid-template-columns:28px_110px_minmax(0,1fr)]">
          <span class="tabular-nums text-teal">{{ i + 1 }}</span><b>{{ name }}</b><span class="col-start-2 text-muted sm:col-start-3">{{ text }}</span>
        </li>
      </ol>
    </section>
  </div>
</template>
