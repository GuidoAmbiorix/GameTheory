<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import HexBoard from './HexBoard.vue'
import { fromName, initial, play, winner, type HexColor, type HexState } from './rules'
import { ITERATIONS } from './mcts'

const props = defineProps<{ difficulty: number }>()
const emit = defineEmits<{ (e: 'finished', result: 'win' | 'loss' | 'draw'): void }>()

const size = ref(7)
const color = ref<HexColor>(1)
const state = ref<HexState | null>(null)
const last = ref<number | null>(null)
const thinking = ref(false)
const over = ref<'win' | 'loss' | null>(null)

let worker: Worker | null = null
onBeforeUnmount(() => worker?.terminate())

function start() {
  state.value = initial(size.value)
  last.value = null
  over.value = null
  if (color.value === 2) machine()
}

function check() {
  const w = winner(state.value!)
  if (!w) return false
  over.value = w === color.value ? 'win' : 'loss'
  emit('finished', over.value)
  return true
}

function machine() {
  thinking.value = true
  worker ??= new Worker(new URL('./hex.worker.ts', import.meta.url), { type: 'module' })
  // Más casillas = más difícil para la misma búsqueda: se escala con el tamaño.
  const iterations = Math.round(ITERATIONS[props.difficulty - 1] * (size.value <= 7 ? 1 : size.value <= 9 ? 1.5 : 2))
  const s = state.value!
  worker.onmessage = (e: MessageEvent<number>) => {
    if (state.value !== s) return
    state.value = play(s, e.data)
    last.value = e.data
    thinking.value = false
    check()
  }
  // El estado es un proxy reactivo y postMessage no puede clonarlo: se manda una copia plana.
  worker.postMessage({ cells: Array.from(s.cells), n: s.n, turn: s.turn, iterations })
}

function move(name: string) {
  if (!state.value || over.value || thinking.value || state.value.turn !== color.value) return
  const i = fromName(name, state.value.n)
  state.value = play(state.value, i)
  last.value = i
  if (!check()) machine()
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div v-if="!state" class="card flex flex-col gap-4 !p-5">
      <div class="flex flex-wrap items-center gap-2">
        <span class="font-mono text-[12px] text-muted">Tablero</span>
        <button v-for="n in [7, 9, 11]" :key="n" class="btn-ghost !py-1.5" :class="size === n ? '!border-teal !text-teal' : ''" @click="size = n">{{ n }}×{{ n }}</button>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <span class="font-mono text-[12px] text-muted">Juegas con</span>
        <button class="btn-ghost !py-1.5" :class="color === 1 ? '!border-[#f87171] !text-[#f87171]' : ''" @click="color = 1">Rojo · empiezas</button>
        <button class="btn-ghost !py-1.5" :class="color === 2 ? '!border-[#60a5fa] !text-[#60a5fa]' : ''" @click="color = 2">Azul · segundo</button>
      </div>
      <p class="text-[14px] text-muted">Sin regla de intercambio: con Rojo tienes la ventaja del primero (el robo de estrategia dice que existe una estrategia ganadora para ti).</p>
      <button class="btn-primary self-start" @click="start">Empezar</button>
    </div>
    <template v-else>
      <div class="card flex justify-center !p-3 sm:!p-5">
        <HexBoard :state="state" :last="last" :interactive="!over && !thinking && state.turn === color" @move="move" />
      </div>
      <p v-if="thinking" class="font-mono text-[13px] text-teal">&gt; la máquina simula partidas…</p>
      <div v-if="over" class="panel-hl flex flex-wrap items-center gap-3 p-4">
        <span class="text-lg font-bold">{{ over === 'win' ? '¡Conectaste!' : 'Conectó la máquina' }}</span>
        <button class="btn-primary ml-auto" @click="state = null">Otra partida</button>
      </div>
    </template>
  </div>
</template>
