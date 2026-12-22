<script setup lang="ts">
import HexBoard from '../HexBoard.vue'
import type { HexState } from '../rules'

defineProps<{ fig: { state: HexState; mark?: number }; interactive?: boolean }>()
const emit = defineEmits<{ (e: 'move', m: string): void }>()
</script>

<template>
  <HexBoard :state="fig.state" :last="fig.mark" :interactive="interactive" @move="emit('move', $event)" />
</template>
