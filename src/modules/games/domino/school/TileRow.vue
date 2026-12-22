<script setup lang="ts">
import DominoTile from '../DominoTile.vue'
import type { Tile } from '../rules'

defineProps<{ tiles: Tile[]; /** Unidas en cadena, como en la mesa. */ chain?: boolean }>()
</script>

<template>
  <div class="flex flex-wrap justify-center" :class="chain ? 'gap-0' : 'gap-2'" role="img" :aria-label="`Fichas ${tiles.map((t) => t.join(' ')).join(', ')}`">
    <template v-for="t in tiles" :key="t.join()">
      <svg v-if="chain && t[0] !== t[1]" viewBox="-.5 -1 2 2" class="h-[60px]"><DominoTile :pips="t" :a="[0, 0]" :b="[1, 0]" /></svg>
      <svg v-else-if="chain" viewBox="-.5 -1 1 2" class="h-[60px]"><DominoTile :pips="t" :a="[0, -0.5]" :b="[0, 0.5]" /></svg>
      <svg v-else viewBox="-.55 -.55 1.1 2.1" class="h-[72px]"><DominoTile :pips="t" :a="[0, 0]" :b="[0, 1]" /></svg>
    </template>
  </div>
</template>
