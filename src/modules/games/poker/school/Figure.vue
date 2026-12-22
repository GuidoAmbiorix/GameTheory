<script setup lang="ts">
import PokerBoard from '../PokerBoard.vue'
import { face, type Card } from '../cards'
import type { Action, Hand } from '../engine'

defineProps<{ fig: { rows?: { label: string; cards: Card[] }[]; hand?: Hand }; interactive?: boolean }>()
const emit = defineEmits<{ (e: 'move', m: { a: Action }): void }>()
</script>

<template>
  <PokerBoard v-if="fig.hand" :state="fig.hand" :interactive="interactive" @move="emit('move', $event)" />
  <div v-else class="felt flex w-full flex-col gap-3 rounded-2xl border border-line p-4">
    <div v-for="r in fig.rows" :key="r.label" class="flex flex-wrap items-center justify-center gap-1.5">
      <span class="w-full text-center font-mono text-[12px] text-ink/70 sm:w-28 sm:text-right">{{ r.label }}</span>
      <span v-for="c in r.cards" :key="c" class="flex h-14 w-10 flex-col items-center justify-center rounded-lg bg-[#f7f4ea] font-bold leading-none" :class="face(c).red ? 'text-[#c81e1e]' : 'text-[#111]'"><span class="text-lg">{{ face(c).rank }}</span><span class="text-lg">{{ face(c).suit }}</span></span>
    </div>
  </div>
</template>

<style scoped>
.felt { background: radial-gradient(ellipse at center, #14532d, #0b2817 85%); }
</style>
