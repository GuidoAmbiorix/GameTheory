<script setup lang="ts">
import { computed } from 'vue'
import type { Cell, Tree } from '../../trains/engine'

/** `set`: rama abierta (0 o 1) en cada cambio, por identificador de nodo. */
const props = defineProps<{ fig: { tree: Tree; set: Record<number, number> }; interactive?: boolean }>()
const at = (c: Cell) => [c[0] * 10 + 5, c[1] * 10 + 5]
const lines = computed(() => props.fig.tree.nodes.filter((n) => n.parent >= 0).map((n) => {
  const p = props.fig.tree.nodes[n.parent]
  return { id: n.id, d: 'M' + n.path.map((c) => at(c).join(' ')).join('L'), open: p.kind === 'root' || p.children[props.fig.set[p.id]] === n.id }
}).sort((a, b) => Number(a.open) - Number(b.open)))
</script>

<template>
  <svg :viewBox="`0 0 ${fig.tree.cols * 10} ${fig.tree.rows * 10}`" class="w-full max-w-[520px] rounded-2xl border border-line bg-bg" role="img" aria-label="Red de vías con cambios numerados y estaciones con letra">
    <path v-for="l in lines" :key="l.id" :d="l.d" fill="none" stroke-linejoin="round" stroke-linecap="round" :class="l.open ? 'stroke-teal' : 'stroke-line'" :stroke-width="l.open ? 1.5 : 1.3" :stroke-dasharray="l.open ? undefined : '1.6 2'" />
    <template v-for="n in fig.tree.nodes" :key="n.id">
      <g :transform="`translate(${at(n.cell).join(' ')})`" text-anchor="middle" font-weight="700">
        <template v-if="n.kind === 'root'"><rect x="-3.6" y="-2.6" width="7.2" height="5.2" rx="1.2" class="fill-gold" /><text y="1.1" font-size="3" class="fill-bg">sale</text></template>
        <template v-else-if="n.kind === 'switch'"><circle r="2.7" class="fill-surface stroke-ink" stroke-width=".5" /><text y="1.3" font-size="3.6" class="fill-ink">{{ n.label }}</text></template>
        <template v-else><rect x="-3.4" y="-3.4" width="6.8" height="6.8" rx="1.6" class="fill-violet" /><text y="1.6" font-size="4.6" class="fill-bg">{{ 'ABCDEFGH'[n.station!] }}</text></template>
      </g>
    </template>
  </svg>
</template>
