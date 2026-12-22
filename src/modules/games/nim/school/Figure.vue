<script setup lang="ts">
import { computed } from 'vue'
import NimBoard from '../NimBoard.vue'
import { HEAP_NAMES, type NimMove } from '../rules'

/** `bits` dibuja la descomposición en potencias en lugar de la mesa. */
const props = defineProps<{ fig: { heaps: number[]; bits?: boolean }; interactive?: boolean }>()
const emit = defineEmits<{ (e: 'move', m: NimMove): void }>()
const cols = computed(() => [8, 4, 2, 1].filter((p) => p <= Math.max(4, ...props.fig.heaps)))
const odd = (p: number) => props.fig.heaps.filter((h) => h & p).length % 2 === 1
</script>

<template>
  <table v-if="fig.bits" class="border-separate border-spacing-1.5 font-mono text-[15px]">
    <thead><tr><th></th><th></th><th v-for="p in cols" :key="p" class="w-14 text-muted">{{ p }}</th></tr></thead>
    <tbody>
      <tr v-for="(h, k) in fig.heaps" :key="k"><th class="pr-1 text-muted">{{ HEAP_NAMES[k] }}</th><td class="pr-2 text-right text-lg font-bold">{{ h }}</td><td v-for="p in cols" :key="p" class="h-10 rounded-lg text-center" :class="h & p ? 'bg-teal-soft font-bold text-teal' : 'bg-bg text-line'">{{ h & p ? p : '·' }}</td></tr>
      <tr><td colspan="2" class="pr-2 text-right text-[13px] text-muted">sobra</td><td v-for="p in cols" :key="p" class="h-10 rounded-lg border text-center font-bold" :class="odd(p) ? 'border-gold text-gold' : 'border-line text-muted'">{{ odd(p) ? p : '0' }}</td></tr>
    </tbody>
  </table>
  <NimBoard v-else :state="{ heaps: fig.heaps, turn: 0 }" :interactive="interactive" :names="['Tú', 'Rival']" @move="emit('move', $event)" />
</template>
