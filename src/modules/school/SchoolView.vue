<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { IconCircleCheckFilled } from '@tabler/icons-vue'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { gameRows, statsOf } from '@/modules/games/records'
import { PASS, ROUND, refOf } from './types'
import { playPath, useSchool } from './registry'
import MindMap from './MindMap.vue'
import MapQuiz from './MapQuiz.vue'

const route = useRoute()
const id = computed(() => String(route.params.game))
const { school, missing } = useSchool(() => id.value)
const rows = useLive(() => gameRows(id.value as never), [], () => id.value)
const lessons = computed(() => statsOf(rows.value).lessonsDone)
const done = computed(() => new Set(school.value?.modules.filter((m) => lessons.value.has(refOf(m.id))).map((m) => m.id)))
const next = computed(() => school.value?.modules.find((m) => !done.value.has(m.id)))
const count = ['', '', '', 'tres', 'cuatro', 'cinco']
</script>

<template>
  <div v-if="school" class="flex flex-col gap-9">
    <PageHeader :eyebrow="`${school.name} · escuela`" :title="`Escuela: ${school.name}`" :lede="school.lede">
      <span class="flex gap-4 font-mono text-[12px] text-muted"><RouterLink :to="playPath(school.id)" class="hover:text-teal">← {{ school.name }}</RouterLink><RouterLink to="/juegos/escuelas" class="hover:text-teal">todas las escuelas</RouterLink></span>
    </PageHeader>

    <RouterLink v-if="next" :to="`/juegos/${id}/escuela/${next.id}`" class="panel-hl flex flex-wrap items-center gap-x-4 gap-y-1 p-4 hover:border-teal">
      <b class="text-xl">{{ done.size ? 'Sigue' : 'Empieza' }}: {{ next.title }}</b><span class="text-muted">{{ next.goal }}</span><span class="ml-auto font-mono text-[12px] text-teal">{{ done.size }} / {{ school.modules.length }} módulos →</span>
    </RouterLink>

    <section class="flex flex-col gap-3">
      <h2 class="text-2xl font-bold">{{ school.word }}: {{ count[school.branches.length] }} miradas</h2>
      <ol class="grid gap-2 sm:grid-cols-2" :class="school.branches.length === 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'">
        <li v-for="b in school.branches" :key="b.letter" class="card flex gap-3 !p-4 lg:flex-col"><b class="text-4xl leading-none text-teal">{{ b.letter }}</b><span><b class="block text-lg">{{ b.name }}</b><span class="text-[15px] text-muted">{{ b.question }}</span></span></li>
      </ol>
      <h3 class="mt-3 text-xl font-bold">{{ school.decide.title }}</h3>
      <p class="text-[15.5px] text-muted">{{ school.decide.lede }}</p>
      <ol class="flex flex-col gap-1.5">
        <li v-for="(r, k) in school.decide.rungs" :key="r.q" class="flex gap-3 rounded-xl border border-line bg-surface px-4 py-2.5" :style="{ marginLeft: `calc(${k} * clamp(4px, 1.6vw, 22px))` }"><b class="font-mono text-teal">{{ k + 1 }}</b><span><b>{{ r.q }}</b> <span class="text-[15px] text-muted">{{ r.a }}</span></span></li>
      </ol>
    </section>

    <MindMap :key="id" :school="school" :done="done" />
    <MapQuiz :key="`q${id}`" :school="school" />

    <section class="flex flex-col gap-3">
      <h2 class="text-2xl font-bold">Los {{ school.modules.length }} módulos</h2>
      <p class="text-[15.5px] text-muted">Van en orden, pero todos están abiertos. Cada uno explica y luego te pone {{ ROUND }} ejercicios; con {{ PASS }} aciertos lo dominas.</p>
      <div class="grid gap-3 md:grid-cols-2">
        <RouterLink v-for="(m, k) in school.modules" :key="m.id" :to="`/juegos/${id}/escuela/${m.id}`" class="card flex items-start gap-3 !p-4 hover:border-teal/60" :class="next?.id === m.id ? '!border-teal' : ''">
          <IconCircleCheckFilled v-if="done.has(m.id)" :size="26" class="flex-none text-teal" /><b v-else class="grid h-[26px] w-[26px] flex-none place-items-center rounded-full border border-line font-mono text-[12px]">{{ k + 1 }}</b>
          <span><span class="block font-mono text-[11px] uppercase tracking-wider text-teal">{{ m.stage }}</span><b class="text-lg">{{ m.title }}</b><span class="block text-[15px] text-muted">{{ m.goal }}</span></span>
        </RouterLink>
      </div>
    </section>

    <section class="flex flex-col gap-2 text-[15px] text-muted">
      <h2 class="text-xl font-bold text-ink">Después, a jugar</h2>
      <p>{{ school.after }}</p>
      <RouterLink :to="playPath(school.id)" class="btn-ghost self-start">Ir a {{ school.name }}</RouterLink>
      <p class="mt-3">{{ school.note }}</p>
    </section>
  </div>
  <p v-else-if="missing" class="text-muted">Esa escuela no existe. <RouterLink to="/juegos/escuelas" class="text-teal underline">Ver todas</RouterLink></p>
  <p v-else class="font-mono text-[13px] text-teal">&gt; abriendo la escuela…</p>
</template>
