<script setup lang="ts">
import { onMounted } from 'vue'
import { useLive } from '@/modules/shared/composables/useLive'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import ProgressBar from '@/modules/shared/components/ProgressBar.vue'
import { courses, courseState, loadCourses, type CourseState } from '../courses'

onMounted(loadCourses)
const states = useLive<CourseState[]>(() => Promise.all(courses.value.map((c) => courseState(c))), [], () => courses.value)
const method = [
  ['Escucha', 'Una escena o una historia corta. Adivinas qué pasa antes de ver la traducción.'],
  ['Repite', 'Dices cada frase encima de la voz, copiando el ritmo.'],
  ['Recuerda', 'Las tarjetas vuelven justo antes de que las olvides.'],
  ['Juega', 'Partidas que solo se ganan entendiendo.'],
  ['Lee', 'El mismo texto, ya sin ayudas. Las letras entran de pocas en pocas.'],
]
</script>

<template>
  <div class="flex flex-col gap-10">
    <PageHeader title="Idiomas" lede="Un mismo método para cualquier idioma: hablas desde el primer día y las letras llegan mientras ya entiendes." />
    <section class="flex flex-col gap-3">
      <h2 class="text-[26px]">Elige un idioma</h2>
      <div class="grid gap-3 md:grid-cols-2">
        <RouterLink v-for="s in states" :key="s.course.id" :to="`/idiomas/${s.course.id}`" class="card group flex flex-col gap-3 !p-5 transition hover:border-teal">
          <span class="flex items-baseline justify-between gap-3"><span class="font-display text-[26px] font-semibold group-hover:text-teal">{{ s.course.name }}</span><span :lang="s.course.voice" class="text-xl text-muted">{{ s.course.native }}</span></span>
          <span class="text-muted">{{ s.course.intro }}</span>
          <ProgressBar :pct="Math.round((s.read / s.total) * 100)" />
          <span class="text-[15px]">{{ s.read }} de {{ s.total }} lecciones<template v-if="s.next">. Sigue: {{ s.next.title }}</template></span>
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
