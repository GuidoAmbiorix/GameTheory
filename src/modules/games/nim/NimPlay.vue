<script setup lang="ts">
import { ref } from 'vue'
import NimBoard from './NimBoard.vue'
import { apply, initial, winner, type NimMove, type NimState } from './rules'
import { aiMove } from './ai'

const props = defineProps<{ difficulty: number }>()
const emit = defineEmits<{ (e: 'finished', result: 'win' | 'loss' | 'draw'): void }>()

// Jugador 0 = tú. Si eliges que empiece la máquina, la máquina es el jugador 0 y tú el 1.
const youFirst = ref(true)
const state = ref<NimState | null>(null)
const thinking = ref(false)
const over = ref<'win' | 'loss' | null>(null)
const me = ref<0 | 1>(0)

function randomHeaps() {
  const n = 3 + Math.floor(Math.random() * 2)
  return Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 7))
}

function start() {
  me.value = youFirst.value ? 0 : 1
  state.value = initial(randomHeaps())
  over.value = null
  if (!youFirst.value) machine()
}

function check() {
  const w = winner(state.value!)
  if (w === null) return false
  over.value = w === me.value ? 'win' : 'loss'
  emit('finished', over.value)
  return true
}

function machine() {
  thinking.value = true
  setTimeout(() => {
    state.value = apply(state.value!, aiMove(state.value!, props.difficulty))
    thinking.value = false
    check()
  }, 650)
}

function play(m: NimMove) {
  if (!state.value || over.value || thinking.value || state.value.turn !== me.value) return
  state.value = apply(state.value, m)
  if (!check()) machine()
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div v-if="!state" class="card flex flex-col gap-3 !p-5">
      <p class="text-[15px] text-muted">Montones al azar. Quien quita la última ficha gana. Antes de cada jugada, calcula la suma nim.</p>
      <label class="flex items-center gap-2 text-[15px]"><input v-model="youFirst" type="checkbox" class="accent-[#a3e635]" /> Empiezo yo</label>
      <button class="btn-primary self-start" @click="start">Repartir</button>
    </div>
    <template v-else>
      <div class="card flex justify-center !p-5">
        <NimBoard :state="state" :interactive="!over && !thinking && state.turn === me" :names="me === 0 ? ['Tú', 'Máquina'] : ['Máquina', 'Tú']" @move="play" />
      </div>
      <p v-if="thinking" class="font-mono text-[13px] text-teal">&gt; la máquina calcula…</p>
      <div v-if="over" class="panel-hl flex flex-wrap items-center gap-3 p-4">
        <span class="text-lg font-bold">{{ over === 'win' ? '¡Ganaste!' : 'Ganó la máquina' }}</span>
        <span class="text-[14px] text-muted">{{ over === 'win' ? 'Llevaste a la máquina a posiciones P.' : 'Revisa con «ver binario» en qué turno pudiste dejar la suma en 0.' }}</span>
        <button class="btn-primary ml-auto" @click="start">Otra partida</button>
      </div>
    </template>
  </div>
</template>
