<script setup lang="ts">
import { IconHexagons, IconCards, IconChess, IconCircles, IconSquares } from '@tabler/icons-vue'
import { db } from '@/db/database'
import { useLive } from '@/modules/shared/composables/useLive'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import { GAMES } from '../registry'
import { statsOf } from '../records'

const icons = { nim: IconCircles, hex: IconHexagons, poker: IconCards, domino: IconSquares, chess: IconChess }
const stats = useLive(async () => {
  const rows = await db.gameRecords.toArray()
  return Object.fromEntries(GAMES.map((g) => [g.id, statsOf(rows.filter((r) => r.game === g.id))]))
}, {} as Record<string, ReturnType<typeof statsOf>>)

const wins = (id: string) => Object.values(stats.value[id]?.byLevel ?? {}).reduce((s, b) => s + b.win, 0)
</script>

<template>
  <div class="flex flex-col gap-8">
    <PageHeader eyebrow="sala de juegos" title="Aprende jugando" lede="Cada juego entrena una idea de la teoría de juegos. Primero estudia partidas comentadas y prueba qué jugarías; después enfréntate a la máquina. Todo suma experiencia a tu personaje." />
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <component
        :is="g.load ? 'RouterLink' : 'div'"
        v-for="g in GAMES"
        :key="g.id"
        :to="g.load ? `/juegos/${g.id}` : undefined"
        class="card group relative flex flex-col gap-3 overflow-hidden !p-5 transition"
        :class="g.load ? 'hover:-translate-y-0.5 hover:border-teal' : 'opacity-60'"
      >
        <span class="absolute inset-x-0 top-0 h-1" :class="g.load ? 'bg-teal' : 'bg-line'"></span>
        <div class="flex items-center gap-3">
          <span class="grid h-11 w-11 place-items-center rounded-xl border border-teal/50 bg-teal-soft text-teal"><component :is="icons[g.id]" :size="24" /></span>
          <span class="flex flex-col">
            <span class="text-lg font-bold group-hover:text-teal">{{ g.name }}</span>
            <span class="font-mono text-[11px] uppercase tracking-wider text-muted">{{ g.tagline }}</span>
          </span>
        </div>
        <p class="text-[15px]">{{ g.trains }}</p>
        <div class="mt-auto flex items-center gap-3 font-mono text-[11px] text-muted">
          <template v-if="g.load">
            <span>{{ stats[g.id]?.lessonsDone.size ?? 0 }} lecciones</span>
            <span>{{ wins(g.id) }} victorias</span>
            <span class="ml-auto text-teal">JUGAR →</span>
          </template>
          <span v-else class="pill bg-line text-muted">Próximamente</span>
        </div>
      </component>
    </div>
  </div>
</template>
