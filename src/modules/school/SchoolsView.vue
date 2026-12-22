<script setup lang="ts">
import { db } from '@/db/database'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { SCHOOLS } from './registry'

const done = useLive(async () => {
  const n: Record<string, number> = {}
  for (const r of await db.gameRecords.toArray()) if (r.kind === 'lesson' && r.ref.startsWith('escuela-') && r.ref !== 'escuela-mapa') n[r.game] = (n[r.game] ?? 0) + 1
  return n
}, {} as Record<string, number>)
const groups = [{ title: 'Juegos de mesa', of: SCHOOLS.filter((s) => !s.gym) }, { title: 'Gimnasio mental', of: SCHOOLS.filter((s) => s.gym) }]
</script>

<template>
  <div class="flex flex-col gap-8">
    <PageHeader eyebrow="juegos · escuelas" title="Escuelas" lede="Cada juego desde cero: una palabra que guía tu turno, un mapa mental y módulos con práctica. Todas funcionan igual, así que aprender la segunda es más fácil.">
      <RouterLink to="/juegos" class="font-mono text-[12px] text-muted hover:text-teal">← sala de juegos</RouterLink>
    </PageHeader>
    <section v-for="g in groups" :key="g.title" class="flex flex-col gap-3">
      <h2 class="text-2xl font-bold">{{ g.title }}</h2>
      <div class="grid gap-3 sm:grid-cols-2">
        <RouterLink v-for="s in g.of" :key="s.id" :to="`/juegos/${s.id}/escuela`" class="card flex flex-col gap-1 !p-5 hover:border-teal">
          <span class="flex items-baseline gap-3"><b class="text-xl">{{ s.name }}</b><b class="ml-auto font-mono tracking-[.2em] text-teal">{{ s.word }}</b></span>
          <span class="text-[15.5px] text-muted">{{ s.line }}</span>
          <span class="font-mono text-[12px]" :class="done[s.id] ? 'text-teal' : 'text-muted'">{{ done[s.id] ? `${done[s.id]} ${done[s.id] === 1 ? 'módulo dominado' : 'módulos dominados'}` : 'sin empezar' }}</span>
        </RouterLink>
      </div>
    </section>
  </div>
</template>
