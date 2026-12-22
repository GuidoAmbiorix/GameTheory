<script setup lang="ts">
import { IconChessKnightFilled, IconChessRookFilled } from '@tabler/icons-vue'

/** `noise`: posiciones 0–23 en tres anillos de ocho. `target`: 0–7 en el anillo exterior. */
defineProps<{ fig: { center?: 0 | 1; target?: number; noise?: number[] }; interactive?: boolean }>()
const spot = (i: number) => { const a = ((i % 8) * Math.PI) / 4; const r = [18, 30, 42][Math.floor(i / 8)]; return { left: `${50 + r * Math.cos(a)}%`, top: `${50 + r * Math.sin(a)}%` } }
</script>

<template>
  <div class="relative aspect-square w-full max-w-[340px] overflow-hidden rounded-2xl border border-line bg-bg">
    <span class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"><component :is="fig.center ? IconChessRookFilled : IconChessKnightFilled" v-if="fig.center !== undefined" :size="38" /><span v-else class="font-mono text-2xl text-muted">+</span></span>
    <span v-for="i in fig.noise" :key="i" class="absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 border-muted" :style="spot(i)"></span>
    <span v-if="fig.target !== undefined" class="absolute h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f2c14e]" :style="spot(16 + fig.target)"></span>
  </div>
</template>
