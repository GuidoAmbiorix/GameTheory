<script setup lang="ts">
import DominoBoard from '../DominoBoard.vue'
import type { DMove, DState, Tile } from '../rules'
import TileRow from './TileRow.vue'

defineProps<{ fig: { tiles?: Tile[]; chain?: boolean; state?: DState }; interactive?: boolean }>()
const emit = defineEmits<{ (e: 'move', m: DMove): void }>()
</script>

<template>
  <div class="flex w-full flex-col items-center gap-3">
    <div v-if="fig.tiles" class="mesa w-full rounded-2xl border border-line p-4"><TileRow :tiles="fig.tiles" :chain="fig.chain" /></div>
    <DominoBoard v-if="fig.state" :state="fig.state" :interactive="interactive" @move="emit('move', $event)" />
  </div>
</template>

<style scoped>
.mesa { background: radial-gradient(ellipse at center, #5a211c, #24100d 80%); }
</style>
