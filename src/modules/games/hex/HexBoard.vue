<script setup lang="ts">
import { computed, ref } from 'vue'
import { toName, type HexState } from './rules'

const props = defineProps<{ state: HexState; interactive?: boolean; last?: number | null }>()
const emit = defineEmits<{ (e: 'move', name: string): void }>()

// Hexágonos con punta arriba. Fila r desplazada media celda por fila: forma de rombo.
const S = 20
const W = Math.sqrt(3) * S
const pad = 34
const hover = ref<number | null>(null)

const cells = computed(() =>
  props.state.cells.map((v, i) => {
    const r = Math.floor(i / props.state.n)
    const c = i % props.state.n
    return { i, v, x: pad + W * (c + r / 2) + W / 2, y: pad + 1.5 * S * r + S }
  }),
)
const viewW = computed(() => pad * 2 + W * (props.state.n + (props.state.n - 1) / 2))
const viewH = computed(() => pad * 2 + 1.5 * S * (props.state.n - 1) + 2 * S)

const hexPath = (x: number, y: number, s = S - 1.2) =>
  Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 180) * (60 * k - 90)
    return `${k ? 'L' : 'M'}${(x + s * Math.cos(a)).toFixed(1)},${(y + s * Math.sin(a)).toFixed(1)}`
  }).join('') + 'Z'

// Bordes: rojo arriba y abajo, azul izquierda y derecha.
const edges = computed(() => {
  const n = props.state.n
  const at = (r: number, c: number) => cells.value[r * n + c]
  const first = at(0, 0)
  const topR = at(0, n - 1)
  const botL = at(n - 1, 0)
  const last = at(n - 1, n - 1)
  const o = S + 6
  return {
    top: `M${first.x - W / 2},${first.y - o} L${topR.x + W / 2},${topR.y - o}`,
    bottom: `M${botL.x - W / 2},${botL.y + o} L${last.x + W / 2},${last.y + o}`,
    // Paralelas a los lados inclinados, por fuera de las esquinas que más sobresalen.
    left: `M${first.x - W / 2 - 6 - S / 2},${first.y + S / 2 + 3.5 - W / 2} L${botL.x - W / 2 - 6},${botL.y + S / 2 + 3.5}`,
    right: `M${topR.x + W / 2 + 6},${topR.y - S / 2 - 3.5} L${last.x + W / 2 + 6 + S / 2},${last.y - S / 2 - 3.5 + W / 2}`,
  }
})

const fill = (v: number, i: number) => {
  if (v === 1) return '#f87171'
  if (v === 2) return '#60a5fa'
  if (props.interactive && hover.value === i) return props.state.turn === 1 ? 'rgba(248,113,113,.35)' : 'rgba(96,165,250,.35)'
  return 'rgb(var(--gt-surface))'
}

function click(i: number) {
  if (props.interactive && props.state.cells[i] === 0) emit('move', toName(i, props.state.n))
}
</script>

<template>
  <div class="flex w-full flex-col items-center gap-2">
    <span class="font-mono text-[12px] text-muted">
      Turno:
      <b :class="state.turn === 1 ? 'text-[#f87171]' : 'text-[#60a5fa]'">{{ state.turn === 1 ? 'Rojo (arriba ↕ abajo)' : 'Azul (izquierda ↔ derecha)' }}</b>
    </span>
    <svg :viewBox="`0 0 ${viewW} ${viewH}`" class="w-full max-w-[640px]" role="img" aria-label="Tablero de Hex">
      <path :d="edges.top" stroke="#f87171" stroke-width="5" stroke-linecap="round" />
      <path :d="edges.bottom" stroke="#f87171" stroke-width="5" stroke-linecap="round" />
      <path :d="edges.left" stroke="#60a5fa" stroke-width="5" stroke-linecap="round" />
      <path :d="edges.right" stroke="#60a5fa" stroke-width="5" stroke-linecap="round" />
      <g v-for="c in cells" :key="c.i">
        <path
          :d="hexPath(c.x, c.y)"
          :fill="fill(c.v, c.i)"
          :stroke="last === c.i ? '#d6a864' : 'rgb(var(--gt-muted) / .45)'"
          :stroke-width="last === c.i ? 2.5 : 1.2"
          :class="interactive && c.v === 0 ? 'cursor-pointer' : ''"
          @mouseenter="hover = c.i"
          @mouseleave="hover = null"
          @click="click(c.i)"
        >
          <title>{{ toName(c.i, state.n) }}</title>
        </path>
      </g>
      <text v-for="k in state.n" :key="'c' + k" :x="cells[k - 1].x" :y="pad - 12" text-anchor="middle" class="fill-[rgb(var(--gt-muted))] font-mono text-[10px]">{{ String.fromCharCode(96 + k) }}</text>
      <text v-for="k in state.n" :key="'r' + k" :x="cells[(k - 1) * state.n].x - W / 2 - 20" :y="cells[(k - 1) * state.n].y + 3" text-anchor="end" class="fill-[rgb(var(--gt-muted))] font-mono text-[10px]">{{ k }}</text>
    </svg>
  </div>
</template>
