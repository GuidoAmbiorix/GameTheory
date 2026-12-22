<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { IconCircleCheckFilled, IconCircle, IconSwords } from '@tabler/icons-vue'
import { useLive } from '@/modules/shared/composables/useLive'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import { useGame } from '../useGame'
import { gameById } from '../registry'
import { gameRows, statsOf } from '../records'
import { progressOf, tierOf } from '../progress'
import LevelMap from '../components/LevelMap.vue'
import { XP } from '@/modules/rpg/rules'
import type { GameId } from '../types'

const route = useRoute()
const id = computed(() => String(route.params.game))
const entry = computed(() => gameById(id.value))
const def = useGame(() => id.value)
const rows = useLive(() => gameRows(id.value as GameId), [], () => id.value)
const stats = computed(() => statsOf(rows.value))
const progress = computed(() => progressOf(rows.value, def.value?.levels ?? 1))
const level = ref(1)
watch(() => progress.value.open, (k) => (level.value = k), { immediate: true })
</script>

<template>
  <div v-if="entry" class="flex flex-col gap-8">
    <PageHeader :eyebrow="`juegos · ${entry.tagline}`" :title="entry.name" :lede="def?.trains ?? entry.trains">
      <RouterLink to="/juegos" class="font-mono text-[12px] text-muted hover:text-teal">← sala de juegos</RouterLink>
    </PageHeader>

    <RouterLink v-if="def?.school" :to="def.school.to" class="panel-hl flex flex-wrap items-center gap-x-4 gap-y-1 p-4 hover:border-teal"><b class="text-xl">{{ def.school.title }}</b><span class="text-muted">{{ def.school.text }}</span><span class="ml-auto font-mono text-[12px] text-teal">entrar →</span></RouterLink>

    <section v-if="def" class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div class="flex flex-col gap-3">
        <h2 class="text-xl font-bold"><span class="eyebrow mr-2">//</span>Lecciones</h2>
        <RouterLink
          v-for="(l, k) in def.lessons"
          :key="l.id"
          :to="`/juegos/${id}/leccion/${l.id}`"
          class="card flex items-start gap-3 !p-4 transition hover:border-teal/60"
        >
          <IconCircleCheckFilled v-if="stats.lessonsDone.has(l.id)" :size="22" class="mt-0.5 flex-none text-teal" />
          <IconCircle v-else :size="22" class="mt-0.5 flex-none text-muted" />
          <span class="flex min-w-0 flex-col gap-0.5">
            <span class="font-mono text-[11px] uppercase tracking-wider text-teal">{{ k + 1 }} · {{ l.concept }}</span>
            <span class="font-bold">{{ l.title }}</span>
            <span class="text-[14px] text-muted">{{ l.summary }}</span>
          </span>
          <span class="ml-auto flex-none font-mono text-[11px] text-muted">+{{ XP.lesson }} XP</span>
        </RouterLink>
      </div>

      <aside class="card flex flex-col gap-4 !p-5">
        <h2 class="flex items-center gap-2 text-xl font-bold"><IconSwords :size="22" class="text-teal" /> Contra la máquina</h2>
        <LevelMap v-model="level" :count="def.levels" :progress="progress" :hint="def.hint" />
        <RouterLink :to="`/juegos/${id}/jugar/${level}`" class="btn-primary justify-center">Jugar nivel {{ level }} · +{{ XP.win * tierOf(level, def.levels) }} XP</RouterLink>
      </aside>
    </section>
    <p v-else class="font-mono text-[13px] text-teal">&gt; cargando juego…</p>
  </div>
  <p v-else class="text-muted">Ese juego no existe.</p>
</template>
