<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useGame } from '../useGame'
import { recordMatch } from '../records'
import { XP } from '@/modules/rpg/rules'

const route = useRoute()
const def = useGame(() => String(route.params.game))
const level = computed(() => Math.min(4, Math.max(1, Number(route.params.level) || 2)))

function finished(result: 'win' | 'loss' | 'draw') {
  if (def.value) recordMatch(def.value.id, result, level.value)
}
</script>

<template>
  <div v-if="def" class="flex flex-col gap-4">
    <header class="flex flex-wrap items-center gap-x-3 gap-y-1">
      <RouterLink :to="`/juegos/${def.id}`" class="eyebrow hover:underline">// {{ def.name }}</RouterLink>
      <h1 class="w-full text-[clamp(22px,4vw,32px)] font-bold">Contra «{{ def.levels[level - 1] }}»</h1>
      <span class="font-mono text-[12px] text-muted">Victoria: +{{ XP.win * level }} XP</span>
    </header>
    <component :is="def.Play" :key="`${def.id}-${level}`" :difficulty="level" @finished="finished" />
  </div>
  <p v-else class="font-mono text-[13px] text-teal">&gt; cargando juego…</p>
</template>
