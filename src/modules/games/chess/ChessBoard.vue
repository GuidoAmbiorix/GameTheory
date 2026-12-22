<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Chess, type Square } from 'chess.js'
import Piece from './Piece.vue'
import type { CMove, CState } from './adapter'

const props = defineProps<{ state: CState; interactive?: boolean; arrow?: string }>()
const emit = defineEmits<{ (e: 'move', m: CMove): void }>()

const NAMES: Record<string, string> = { p: 'peón', r: 'torre', n: 'caballo', b: 'alfil', q: 'dama', k: 'rey' }
const game = computed(() => new Chess(props.state.fen))
const flip = computed(() => props.state.hero === 'b')
const squares = computed(() => Array.from({ length: 64 }, (_, i) => {
  const k = flip.value ? 63 - i : i
  const sq = ('abcdefgh'[k % 8] + (8 - Math.floor(k / 8))) as Square
  return { sq, dark: (Math.floor(k / 8) + k) % 2 === 1, piece: game.value.get(sq), file: i >= 56 ? sq[0] : '', rank: i % 8 === 0 ? sq[1] : '' }
}))
const checked = computed(() => (game.value.inCheck() ? game.value.findPiece({ type: 'k', color: game.value.turn() })[0] : ''))
const from = ref<Square | null>(null)
const promo = ref<string | null>(null)
watch(() => props.state, () => { from.value = null; promo.value = null })
const targets = computed(() => new Set(from.value ? game.value.moves({ square: from.value, verbose: true }).map((m) => m.to as string) : []))

function tap(sq: Square) {
  if (!props.interactive) return
  if (from.value && targets.value.has(sq)) return go(sq)
  const p = game.value.get(sq)
  from.value = p && p.color === game.value.turn() && from.value !== sq ? sq : null
}
function go(to: string) {
  const m = from.value + to
  if (game.value.moves({ square: from.value!, verbose: true }).some((x) => x.to === to && x.promotion)) promo.value = m
  else emit('move', m)
}
function drop(sq: Square) {
  if (from.value && targets.value.has(sq)) go(sq)
}
const line = computed(() => {
  if (!props.arrow) return null
  const at = (s: string) => { const x = s.charCodeAt(0) - 97; const y = 8 - Number(s[1]); return flip.value ? [7.5 - x, 7.5 - y] : [x + 0.5, y + 0.5] }
  const [a, b] = [at(props.arrow.slice(0, 2)), at(props.arrow.slice(2, 4))]
  return { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }
})
</script>

<template>
  <div class="relative w-full max-w-[560px] select-none">
    <div class="grid aspect-square grid-cols-8 overflow-hidden rounded-xl border border-line" role="group" aria-label="Tablero de ajedrez">
      <button
        v-for="s in squares"
        :key="s.sq"
        class="sq relative grid aspect-square place-items-center"
        :class="[s.dark ? 'bg-[#4b7a5e]' : 'bg-[#dfe8d2]', state.last?.includes(s.sq) ? 'last' : '', from === s.sq ? 'from' : '', checked === s.sq ? 'check' : '', interactive ? '' : 'cursor-default']"
        :aria-label="`${s.sq}${s.piece ? ` ${NAMES[s.piece.type]} ${s.piece.color === 'w' ? 'blanco' : 'negro'}` : ''}${targets.has(s.sq) ? ', jugada posible' : ''}`"
        :tabindex="interactive ? 0 : -1"
        @click="tap(s.sq)"
        @dragover.prevent
        @drop.prevent="drop(s.sq)"
      >
        <span v-if="s.rank" class="absolute left-0.5 top-0 text-[10px] font-bold" :class="s.dark ? 'text-[#dfe8d2]' : 'text-[#4b7a5e]'">{{ s.rank }}</span>
        <span v-if="s.file" class="absolute bottom-0 right-0.5 text-[10px] font-bold" :class="s.dark ? 'text-[#dfe8d2]' : 'text-[#4b7a5e]'">{{ s.file }}</span>
        <span v-if="s.piece" class="h-[90%] w-[90%]" :draggable="interactive && s.piece.color === game.turn()" @dragstart="from = s.sq"><Piece :type="s.piece.type" :white="s.piece.color === 'w'" /></span>
        <span v-if="targets.has(s.sq)" class="pointer-events-none absolute rounded-full" :class="s.piece ? 'inset-[5%] border-[4px] border-[#1a2e05]/50' : 'h-[28%] w-[28%] bg-[#1a2e05]/45'"></span>
      </button>
    </div>
    <svg v-if="line" viewBox="0 0 8 8" class="pointer-events-none absolute inset-0" aria-hidden="true">
      <defs><marker id="tip" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="3.5" markerHeight="3.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#f59e0b" /></marker></defs>
      <line v-bind="line" stroke="#f59e0b" stroke-width=".16" stroke-opacity=".9" marker-end="url(#tip)" />
    </svg>
    <div v-if="promo" class="absolute inset-0 grid place-items-center rounded-xl bg-bg/70">
      <div class="card flex gap-2 !p-3" role="group" aria-label="Elige la pieza"><button v-for="t in ['q', 'r', 'b', 'n']" :key="t" class="h-14 w-14 rounded-lg border border-line bg-[#7fa58c] hover:border-teal" :aria-label="NAMES[t]" @click="emit('move', promo + t)"><Piece :type="t" :white="game.turn() === 'w'" /></button></div>
    </div>
  </div>
</template>

<style scoped>
.last { box-shadow: inset 0 0 0 100px rgba(250, 204, 21, .38); }
.from { box-shadow: inset 0 0 0 100px rgba(163, 230, 53, .55); }
.check { box-shadow: inset 0 0 0 100px rgba(239, 68, 68, .6); }
.sq:focus-visible { outline: 3px solid #a3e635; outline-offset: -3px; z-index: 1; }
</style>
