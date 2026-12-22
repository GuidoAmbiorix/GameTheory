<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useGame } from '../useGame'
import { recordMatch } from '../records'
import { tierOf } from '../progress'
import { XP } from '@/modules/rpg/rules'

const route = useRoute()
const def = useGame(() => String(route.params.game))
const level = computed(() => Math.min(def.value?.levels ?? 1, Math.max(1, Number(route.params.level) || 1)))
const tier = computed(() => tierOf(level.value, def.value?.levels ?? 1))
const won = ref(false)
watch(level, () => (won.value = false))

async function finished(result: 'win' | 'loss' | 'draw') {
  if (!def.value) return
  await recordMatch(def.value.id, result, tier.value, level.value)
  if (result === 'win') won.value = true
}
</script>

<template>
  <div v-if="def" class="flex flex-col gap-4">
    <header class="flex flex-wrap items-center gap-x-3 gap-y-1">
      <RouterLink :to="`/juegos/${def.id}`" class="eyebrow hover:underline">// {{ def.name }}</RouterLink>
      <h1 class="w-full text-[clamp(22px,4vw,32px)] font-bold">Nivel {{ level }} de {{ def.levels }}</h1>
      <span class="text-[14px] text-muted">{{ def.hint(level) }} <span class="font-mono text-[12px]">Victoria: +{{ XP.win * tier }} XP</span></span>
    </header>
    <component :is="def.Play" :key="`${def.id}-${level}`" :difficulty="level" @finished="finished" />
    <div v-if="won" class="flex flex-wrap items-center gap-3" role="status">
      <span><span class="text-gold">★</span> Una estrella más en este nivel. Tres victorias lo completan.</span>
      <RouterLink v-if="level < def.levels" :to="`/juegos/${def.id}/jugar/${level + 1}`" class="btn-primary">Nivel {{ level + 1 }} →</RouterLink>
    </div>
  </div>
  <p v-else class="font-mono text-[13px] text-teal">&gt; cargando juego…</p>
</template>
