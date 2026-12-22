<script setup lang="ts">
import { computed, ref } from 'vue'
import { BRANCHES, IDEAS, type Letter } from './framework'
import { recordLesson } from '../../records'
import { refOf } from './modules'

const N = 10
const deck = ref<typeof IDEAS>([])
const k = ref(0)
const picked = ref<Letter | null>(null)
const ok = ref(0)
const now = computed(() => deck.value[k.value])
const over = computed(() => deck.value.length > 0 && k.value >= deck.value.length)

function start() {
  deck.value = IDEAS.map((i) => ({ i, r: Math.random() })).sort((a, b) => a.r - b.r).slice(0, N).map((x) => x.i)
  k.value = ok.value = 0
  picked.value = null
}
function pick(l: Letter) {
  if (picked.value) return
  picked.value = l
  if (l === now.value.letter) ok.value++
}
function next() {
  k.value++
  picked.value = null
  if (over.value && ok.value >= N - 1) recordLesson('domino', refOf('mapa'))
}
</script>

<template>
  <section class="card flex flex-col gap-4 !p-5">
    <div class="flex flex-wrap items-center gap-3"><h2 class="text-xl font-bold">Reconstruye el mapa</h2><span v-if="deck.length && !over" class="font-mono text-[12px] text-muted">{{ k + 1 }} / {{ N }} · {{ ok }} bien</span></div>
    <template v-if="!deck.length || over">
      <p v-if="over"><b class="text-teal">{{ ok }} de {{ N }}.</b> {{ ok >= N - 1 ? 'El mapa ya está en tu cabeza. Repítelo en unos días para que se quede.' : 'Repasa las ramas donde fallaste y vuelve mañana: recordar con esfuerzo es lo que fija.' }}</p>
      <p v-else class="text-[15.5px] text-muted">Lees una regla y dices a qué mirada pertenece. Con {{ N - 1 }} de {{ N }} la completas.</p>
      <button class="btn-primary self-start" @click="start">{{ over ? 'Otra vez' : 'Empezar' }}</button>
    </template>
    <template v-else>
      <p class="text-xl font-bold">«{{ now.rule }}»</p>
      <div class="flex flex-wrap gap-2">
        <button v-for="b in BRANCHES" :key="b.letter" class="btn-ghost" :disabled="!!picked" :class="!picked ? '' : b.letter === now.letter ? '!border-teal !bg-teal-soft !opacity-100' : b.letter === picked ? '!border-red !opacity-100' : ''" @click="pick(b.letter)"><b class="text-teal">{{ b.letter }}</b> {{ b.name }}</button>
      </div>
      <template v-if="picked">
        <p class="rounded-xl p-3 text-[15.5px]" :class="picked === now.letter ? 'bg-teal-soft' : 'bg-gold-soft'" role="status"><b>{{ now.title }}.</b> {{ now.why }}</p>
        <button class="btn-primary self-start" @click="next">Seguir</button>
      </template>
    </template>
  </section>
</template>
