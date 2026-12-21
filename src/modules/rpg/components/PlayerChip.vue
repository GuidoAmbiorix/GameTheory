<script setup lang="ts">
import { computed } from 'vue'
import { useCharacterStore } from '@/stores/character'

defineProps<{ compact?: boolean }>()
const store = useCharacterStore()
const c = computed(() => store.character)
const pct = computed(() => Math.round((c.value.into / c.value.need) * 100))
</script>

<template>
  <RouterLink v-if="compact" to="/personaje" class="flex flex-none items-center gap-1.5 rounded-lg border border-teal/40 bg-teal-soft px-2 py-1 font-mono text-[11px] font-bold text-teal" aria-label="Tu personaje">
    NV {{ c.level }}
  </RouterLink>
  <RouterLink v-else to="/personaje" class="flex flex-col gap-1.5 rounded-xl border border-line bg-surface p-3 transition hover:border-teal/60">
    <span class="flex items-baseline justify-between gap-2">
      <span class="truncate font-bold">{{ store.name }}</span>
      <span class="flex-none font-mono text-[11px] text-teal">NV {{ c.level }}</span>
    </span>
    <span class="font-mono text-[10.5px] uppercase tracking-wider text-muted">{{ c.title }}</span>
    <span class="block h-1.5 overflow-hidden rounded-full bg-line">
      <span class="block h-full rounded-full bg-teal shadow-[0_0_8px_rgb(var(--gt-teal)/.6)] transition-[width] duration-500" :style="{ width: pct + '%' }"></span>
    </span>
    <span class="font-mono text-[10.5px] text-muted">{{ c.into.toLocaleString('es') }} / {{ c.need.toLocaleString('es') }} XP</span>
  </RouterLink>
</template>
