<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import DominoTile from './DominoTile.vue'
import { ends, legal, pips, same, type DMove, type DState, type Tile } from './rules'
import { table } from './layout'

const props = defineProps<{ state: DState; interactive?: boolean }>()
const emit = defineEmits<{ (e: 'move', m: DMove): void }>()

const NAMES = ['Tú', 'Rival derecho', 'Compañero', 'Rival izquierdo']
const view = computed(() => table(props.state.line, props.state.anchor))
const moves = computed(() => (props.state.turn === 0 ? legal(props.state) : []))
const mustPass = computed(() => props.interactive && moves.value.length === 1 && moves.value[0] === null)
const e = computed(() => ends(props.state))
const picked = ref<Tile | null>(null)
watch(() => props.state, () => (picked.value = null))
const options = (t: Tile) => moves.value.filter((m) => m && same(m.tile, t)) as NonNullable<DMove>[]
const notes = ref(true)
const lastSaid = (seat: number) => {
  const l = [...props.state.log].reverse().find((x) => x.seat === seat)
  return l ? (l.move ? l.move.tile.join('·') : 'pasó') : ''
}
const lastIndex = computed(() => {
  const l = [...props.state.log].reverse().find((x) => x.move)
  return l ? (l.move!.side === 'L' && l.ends ? 0 : props.state.line.length - 1) : -1
})
function tap(t: Tile) {
  if (!props.interactive) return
  const o = options(t)
  if (o.length === 1) emit('move', o[0])
  else if (o.length) picked.value = t
}
</script>

<template>
  <div class="flex w-full max-w-[720px] flex-col gap-3">
    <div class="grid grid-cols-3 gap-2 text-center">
      <div v-for="s in [3, 2, 1]" :key="s" class="flex flex-col items-center gap-1 rounded-xl border px-1 py-2" :class="state.turn === s && !state.over ? 'border-teal bg-teal-soft' : 'border-line bg-bg'">
        <b class="text-[13px] leading-tight sm:text-[15px]" :class="s === 2 ? 'text-teal' : ''">{{ NAMES[s] }}</b>
        <span v-if="!state.over" class="flex gap-0.5" :aria-label="`${state.hands[s].length} fichas`"><i v-for="k in state.hands[s].length" :key="k" class="h-4 w-2 rounded-[2px] bg-[#e9e4d2]"></i></span>
        <span v-else class="flex flex-wrap justify-center gap-0.5">
          <svg v-for="t in state.hands[s]" :key="t.join()" viewBox="-.55 -.55 1.1 2.1" class="h-9"><DominoTile :pips="t" :a="[0, 0]" :b="[0, 1]" /></svg>
          <span class="w-full font-mono text-[11px] text-muted">{{ pips(state.hands[s]) }} puntos</span>
        </span>
        <span class="min-h-[16px] font-mono text-[12px]" :class="lastSaid(s) === 'pasó' ? 'text-gold' : 'text-muted'">{{ lastSaid(s) }}</span>
        <span v-if="notes && state.lacks[s].some(Boolean)" class="font-mono text-[11px] text-gold">sin {{ state.lacks[s].map((v, k) => (v ? k : '')).filter((x) => x !== '').join(' ') }}</span>
      </div>
    </div>

    <div class="mesa rounded-2xl border border-line p-2">
      <svg :viewBox="`${view.x} ${view.y} ${view.w} ${view.h}`" class="mx-auto block max-h-[440px] w-full" role="img" :aria-label="e ? `Mesa: extremos ${e[0]} y ${e[1]}` : 'Mesa vacía'">
        <DominoTile v-for="(p, k) in view.pieces" :key="p.tile[0] < p.tile[1] ? p.tile.join() : [p.tile[1], p.tile[0]].join()" :pips="p.tile" :a="p.a" :b="p.b" :glow="k === lastIndex" class="put" />
      </svg>
    </div>
    <p class="text-center font-mono text-[12px] text-muted">
      <template v-if="e">Extremos <b class="text-ink">{{ e[0] }}</b> y <b class="text-ink">{{ e[1] }}</b> · </template><button class="underline hover:text-teal" :aria-pressed="notes" @click="notes = !notes">{{ notes ? 'ocultar' : 'ver' }} lo que revelan los pases</button>
    </p>

    <div class="flex flex-wrap justify-center gap-2">
      <button
        v-for="t in state.hands[0]"
        :key="t.join()"
        class="rounded-lg p-0.5 transition"
        :class="[interactive && options(t).length ? 'hover:-translate-y-1.5' : interactive ? 'opacity-40' : 'cursor-default', picked && same(picked, t) ? '-translate-y-2 ring-2 ring-teal' : '']"
        :disabled="!interactive || !options(t).length"
        :aria-label="`Ficha ${t[0]} ${t[1]}`"
        @click="tap(t)"
      >
        <svg viewBox="-.55 -.55 1.1 2.1" class="h-[74px] sm:h-[84px]"><DominoTile :pips="t" :a="[0, 0]" :b="[0, 1]" :glow="interactive && !!options(t).length" /></svg>
      </button>
    </div>
    <div v-if="picked" class="flex flex-wrap justify-center gap-2">
      <button v-for="o in options(picked)" :key="o.side" class="btn-primary" @click="emit('move', o)">{{ o.side === 'L' ? `← en el ${e![0]}` : `en el ${e![1]} →` }}</button>
    </div>
    <button v-if="mustPass" class="btn-primary self-center" @click="emit('move', null)">No tengo: pasar</button>
  </div>
</template>

<style scoped>
.mesa { background: radial-gradient(ellipse at center, #5a211c, #24100d 80%); }
.put { animation: put .25s ease-out; }
@keyframes put { from { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .put { animation: none; } }
</style>
