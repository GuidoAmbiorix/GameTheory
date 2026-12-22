<script setup lang="ts">
import { computed } from 'vue'

/** Ficha en unidades de media ficha; va dentro de un <svg>. */
const props = defineProps<{ pips: [number, number]; a: [number, number]; b: [number, number]; glow?: boolean }>()
const DOTS: [number, number][][] = [
  [], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, 1], [-1, 1], [1, -1]],
  [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]],
]
const box = computed(() => ({ x: Math.min(props.a[0], props.b[0]) - 0.47, y: Math.min(props.a[1], props.b[1]) - 0.47, w: Math.abs(props.a[0] - props.b[0]) + 0.94, h: Math.abs(props.a[1] - props.b[1]) + 0.94 }))
const flat = computed(() => props.a[1] === props.b[1])
const dots = computed(() => [props.a, props.b].flatMap((c, k) => DOTS[props.pips[k]].map(([x, y]) => (flat.value ? [c[0] + y * 0.26, c[1] + x * 0.26] : [c[0] + x * 0.26, c[1] + y * 0.26]))))
const mid = computed(() => [(props.a[0] + props.b[0]) / 2, (props.a[1] + props.b[1]) / 2])
</script>

<template>
  <g>
    <rect :x="box.x + 0.04" :y="box.y + 0.09" :width="box.w" :height="box.h" rx=".16" fill="rgba(0,0,0,.4)" />
    <rect :x="box.x" :y="box.y" :width="box.w" :height="box.h" rx=".16" fill="#fbf8ee" :stroke="glow ? '#b98a45' : '#b9b29b'" :stroke-width="glow ? 0.12 : 0.04" />
    <line :x1="mid[0] - (flat ? 0 : 0.32)" :x2="mid[0] + (flat ? 0 : 0.32)" :y1="mid[1] - (flat ? 0.32 : 0)" :y2="mid[1] + (flat ? 0.32 : 0)" stroke="#8d866f" stroke-width=".05" />
    <circle v-for="(d, k) in dots" :key="k" :cx="d[0]" :cy="d[1]" r=".105" fill="#16201b" />
  </g>
</template>
