<script setup lang="ts">
import { IconHexagons, IconCards, IconChess, IconCircles, IconSquares, IconBolt, IconEye, IconSearch, IconGauge, IconMasksTheater, IconCloudFog, IconTrain, IconGavel, IconDice5 } from '@tabler/icons-vue'
import { db } from '@/db/database'
import { useLive } from '@/modules/shared/composables/useLive'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import { GAMES } from '../registry'
import { statsOf } from '../records'
import { GYM, todaySession } from '@/modules/gym/registry'

const icons = { nim: IconCircles, hex: IconHexagons, poker: IconCards, domino: IconSquares, chess: IconChess }
const gymIcons = { niebla: IconCloudFog, trenes: IconTrain, relampago: IconBolt, visual: IconEye, regla: IconSearch, calibracion: IconGauge, dilema: IconMasksTheater, subasta: IconGavel, mentiroso: IconDice5 }
const paceTone = { 'rápido': 'bg-gold-soft text-gold', lento: 'bg-violet-soft text-violet', medir: 'bg-teal-soft text-teal' }
const session = todaySession()
const today = new Date().toDateString()
const doneToday = useLive(async () => new Set((await db.gameRecords.toArray()).filter((r) => new Date(r.at).toDateString() === today).map((r) => r.game as string)), new Set<string>())
const stats = useLive(async () => {
  const rows = await db.gameRecords.toArray()
  return Object.fromEntries(GAMES.map((g) => [g.id, statsOf(rows.filter((r) => r.game === g.id))]))
}, {} as Record<string, ReturnType<typeof statsOf>>)

const wins = (id: string) => Object.values(stats.value[id]?.byLevel ?? {}).reduce((s, b) => s + b.win, 0)
</script>

<template>
  <div class="flex flex-col gap-8">
    <PageHeader eyebrow="sala de juegos" title="Aprende jugando" lede="Partidas comentadas y contra la máquina para aprender teoría de juegos, y ejercicios cortos para pensar rápido, pensar despacio y medir tu claridad." />

    <section class="panel-hl flex flex-col gap-3 p-4 sm:p-5">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <h2 class="text-xl font-bold">Sesión de hoy · {{ session.reduce((s, g) => s + g.minutes, 0) }} min</h2>
        <RouterLink to="/juegos/ciencia" class="font-mono text-[12px] text-teal hover:underline">qué dice la ciencia →</RouterLink>
      </div>
      <ol class="grid gap-2 sm:grid-cols-3">
        <li v-for="(g, k) in session" :key="g.id">
          <RouterLink :to="`/juegos/gimnasio/${g.id}`" class="flex items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5 transition hover:border-teal">
            <span class="font-mono font-bold" :class="doneToday.has(g.id) ? 'text-teal' : 'text-muted'">{{ doneToday.has(g.id) ? '✓' : k + 1 }}</span>
            <span class="flex flex-col"><span class="font-bold">{{ g.name }}</span><span class="font-mono text-[11px] text-muted">{{ g.pace }} · {{ g.minutes }} min</span></span>
          </RouterLink>
        </li>
      </ol>
    </section>

    <RouterLink to="/juegos/escuelas" class="panel-hl flex flex-wrap items-center gap-x-4 gap-y-1 p-4 hover:border-teal"><b class="text-xl">Escuelas</b><span class="text-muted">Todos los juegos desde cero, cada uno con su método y su mapa mental.</span><span class="ml-auto font-mono text-[12px] text-teal">ver las 14 →</span></RouterLink>

    <section class="flex flex-col gap-3">
      <h2 class="text-2xl font-bold">Gimnasio mental</h2>
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <RouterLink v-for="g in GYM" :key="g.id" :to="`/juegos/gimnasio/${g.id}`" class="card group flex flex-col gap-3 !p-5 transition hover:-translate-y-0.5 hover:border-teal">
          <div class="flex items-center gap-3">
            <span class="grid h-11 w-11 flex-none place-items-center rounded-xl border border-teal/50 bg-teal-soft text-teal"><component :is="gymIcons[g.id]" :size="24" /></span>
            <span class="flex min-w-0 flex-col"><span class="text-lg font-bold group-hover:text-teal">{{ g.name }}</span><span class="font-mono text-[11px] uppercase tracking-wider text-muted">{{ g.tagline }}</span></span>
            <span class="pill ml-auto self-start" :class="paceTone[g.pace]">{{ g.pace }}</span>
          </div>
          <p class="text-[15px]">{{ g.trains }}</p>
        </RouterLink>
      </div>
    </section>

    <h2 class="-mb-5 text-2xl font-bold">Juegos con lecciones</h2>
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
