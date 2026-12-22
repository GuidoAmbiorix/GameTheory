<script setup lang="ts">
import { computed } from 'vue'
import { IconCircleCheckFilled } from '@tabler/icons-vue'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { gameRows, statsOf } from '../../records'
import { BRANCHES, MEASURE } from './framework'
import { RUNGS } from './ladder'
import { MODULES, refOf } from './modules'
import MindMap from './MindMap.vue'
import MapQuiz from './MapQuiz.vue'

const rows = useLive(() => gameRows('domino'), [])
const lessons = computed(() => statsOf(rows.value).lessonsDone)
const done = computed(() => new Set(MODULES.filter((m) => lessons.value.has(refOf(m.id))).map((m) => m.id)))
const next = computed(() => MODULES.find((m) => !done.value.has(m.id)))
</script>

<template>
  <div class="flex flex-col gap-9">
    <PageHeader eyebrow="dominó · escuela" title="Escuela de dominó" lede="Desde qué es una ficha hasta leer la mesa. Un solo método, COMPA, y un mapa que se va encendiendo con lo que dominas.">
      <RouterLink to="/juegos/domino" class="font-mono text-[12px] text-muted hover:text-teal">← dominó</RouterLink>
    </PageHeader>

    <RouterLink v-if="next" :to="`/juegos/domino/escuela/${next.id}`" class="panel-hl flex flex-wrap items-center gap-x-4 gap-y-1 p-4 hover:border-teal">
      <b class="text-xl">{{ done.size ? 'Sigue' : 'Empieza' }}: {{ next.title }}</b><span class="text-muted">{{ next.goal }}</span><span class="ml-auto font-mono text-[12px] text-teal">{{ done.size }} / {{ MODULES.length }} módulos →</span>
    </RouterLink>

    <section class="flex flex-col gap-3">
      <h2 class="text-2xl font-bold">COMPA: cinco miradas antes de jugar</h2>
      <ol class="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <li v-for="b in BRANCHES" :key="b.letter" class="card flex gap-3 !p-4 lg:flex-col"><b class="text-4xl leading-none text-teal">{{ b.letter }}</b><span><b class="block text-lg">{{ b.name }}</b><span class="text-[15px] text-muted">{{ b.question }}</span></span></li>
      </ol>
      <h3 class="mt-3 text-xl font-bold">Y para decidir, la escalera</h3>
      <p class="text-[15.5px] text-muted">Baja y detente en el primer peldaño que se cumpla.</p>
      <ol class="flex flex-col gap-1.5">
        <li v-for="r in RUNGS" :key="r.id" class="flex gap-3 rounded-xl border border-line bg-surface px-4 py-2.5" :style="{ marginLeft: `calc(${r.id - 1} * clamp(4px, 1.6vw, 22px))` }"><b class="font-mono text-teal">{{ r.id }}</b><span><b>{{ r.q }}</b> <span class="text-[15px] text-muted">{{ r.a }}</span></span></li>
      </ol>
    </section>

    <MindMap :done="done" />
    <MapQuiz />

    <section class="flex flex-col gap-3">
      <h2 class="text-2xl font-bold">Los {{ MODULES.length }} módulos</h2>
      <p class="text-[15.5px] text-muted">Van en orden, pero todos están abiertos. Cada uno explica y luego te pone 8 ejercicios nuevos; con 6 aciertos lo dominas.</p>
      <div class="grid gap-3 md:grid-cols-2">
        <RouterLink v-for="(m, k) in MODULES" :key="m.id" :to="`/juegos/domino/escuela/${m.id}`" class="card flex items-start gap-3 !p-4 hover:border-teal/60" :class="next?.id === m.id ? '!border-teal' : ''">
          <IconCircleCheckFilled v-if="done.has(m.id)" :size="26" class="flex-none text-teal" /><b v-else class="grid h-[26px] w-[26px] flex-none place-items-center rounded-full border border-line font-mono text-[12px]">{{ k + 1 }}</b>
          <span><span class="block font-mono text-[11px] uppercase tracking-wider text-teal">{{ m.stage }}</span><b class="text-lg">{{ m.title }}</b><span class="block text-[15px] text-muted">{{ m.goal }}</span></span>
        </RouterLink>
      </div>
    </section>

    <section class="flex flex-col gap-2 text-[15px] text-muted">
      <h2 class="text-xl font-bold text-ink">Después, a la mesa</h2>
      <p>En la partida puedes activar el entrenador: te muestra las cinco letras tapadas. Respóndelas tú y destápalas para comprobar. Cuando aciertes sin mirar, apágalo.</p>
      <RouterLink to="/juegos/domino/jugar/1" class="btn-ghost self-start">Jugar con entrenador</RouterLink>
      <p class="mt-3">{{ MEASURE }}</p>
    </section>
  </div>
</template>
