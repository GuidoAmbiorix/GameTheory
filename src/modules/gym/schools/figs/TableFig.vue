<script setup lang="ts">
import type { Grid } from '../../logic/matrix'

/** Figura común del gimnasio: tabla, fichas sueltas, dados o matriz de pagos. */
export interface Fig { head?: string[]; rows?: string[][]; chips?: (string | number)[]; dice?: { label: string; dice: number[] }[]; matrix?: { a: Grid; b?: Grid; col?: number } }
defineProps<{ fig: Fig; interactive?: boolean }>()
const DOTS: Record<number, [number, number][]> = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]] }
</script>

<template>
  <div class="flex w-full flex-col items-center gap-3">
    <table v-if="fig.rows" class="w-full max-w-lg border-separate border-spacing-y-1.5 text-[15.5px]">
      <thead v-if="fig.head"><tr><th v-for="h in fig.head" :key="h" class="px-3 text-left font-mono text-[12px] font-normal text-muted">{{ h }}</th></tr></thead>
      <tbody><tr v-for="(r, k) in fig.rows" :key="k"><td v-for="(c, j) in r" :key="j" class="bg-bg px-3 py-2 first:rounded-l-lg first:font-bold last:rounded-r-lg">{{ c }}</td></tr></tbody>
    </table>
    <div v-if="fig.chips" class="flex flex-wrap justify-center gap-2"><span v-for="(c, k) in fig.chips" :key="k" class="rounded-lg border border-line bg-bg px-3 py-2 font-mono text-lg font-bold">{{ c }}</span></div>
    <div v-for="d in fig.dice" :key="d.label" class="flex w-full flex-wrap items-center justify-center gap-2">
      <span class="w-full text-center font-mono text-[12px] text-muted">{{ d.label }}</span>
      <svg v-for="(n, k) in d.dice" :key="k" viewBox="0 0 40 40" class="h-12 w-12" role="img" :aria-label="n ? `Dado con ${n}` : 'Dado oculto'">
        <rect x="1" y="1" width="38" height="38" rx="8" :fill="n ? '#f7f4ea' : 'rgb(var(--gt-line))'" />
        <circle v-for="([x, y], j) in DOTS[n] ?? []" :key="j" :cx="10 + x * 10" :cy="10 + y * 10" r="3.8" fill="#111" />
        <text v-if="!n" x="20" y="27" text-anchor="middle" font-size="20" class="fill-muted">?</text>
      </svg>
    </div>
    <table v-if="fig.matrix" class="border-separate border-spacing-1.5 text-center">
      <thead><tr><th></th><th v-for="(c, j) in ['Izquierda', 'Derecha']" :key="c" class="px-2 pb-1 text-[14px]" :class="fig.matrix.col === j ? 'text-gold' : 'text-muted'">{{ c }}</th></tr></thead>
      <tbody>
        <tr v-for="(r, i) in ['Arriba', 'Abajo']" :key="r">
          <th class="pr-2 text-right text-[14px] text-teal">{{ r }}</th>
          <td v-for="j in [0, 1]" :key="j" class="h-16 w-24 rounded-xl border font-mono text-xl font-bold sm:w-28" :class="fig.matrix.col === j ? 'border-gold bg-gold-soft' : 'border-line bg-bg'"><span class="text-teal">{{ fig.matrix.a[i][j] }}</span><template v-if="fig.matrix.b"><span class="text-muted"> , </span><span class="text-gold">{{ fig.matrix.b[i][j] }}</span></template></td>
        </tr>
      </tbody>
      <caption class="caption-bottom pt-1 text-[13px]"><span class="text-teal">tus pagos</span><template v-if="fig.matrix.b"> · <span class="text-gold">pagos del rival</span></template></caption>
    </table>
  </div>
</template>
