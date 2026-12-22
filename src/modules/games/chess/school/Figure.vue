<script setup lang="ts">
import { computed } from 'vue'
import ChessBoard from '../ChessBoard.vue'

/** `free`: se puede tocar una pieza para ver adónde va, sin moverla. */
const props = defineProps<{ fig: { fen: string; hero?: 'w' | 'b'; mark?: string; arrow?: string; free?: boolean }; interactive?: boolean }>()
const emit = defineEmits<{ (e: 'move', m: string): void }>()
const state = computed(() => ({ fen: props.fig.fen, hero: props.fig.hero ?? 'w', last: props.fig.mark ? ([props.fig.mark, props.fig.mark] as [string, string]) : undefined }))
</script>

<template>
  <ChessBoard :state="state" :arrow="fig.arrow" :interactive="interactive || fig.free" class="!max-w-[460px]" @move="fig.free || emit('move', $event)" />
</template>
