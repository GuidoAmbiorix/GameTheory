<script setup lang="ts">
import { computed, ref } from 'vue'
import { recordLesson } from '@/modules/games/records'
import { mix } from './kit'
import { ideasOf, refOf, type School } from './types'

const props = defineProps<{ school: School }>()
const N = 10
const deck = ref<ReturnType<typeof ideasOf>>([])
const k = ref(0)
const picked = ref<number | null>(null)
const ok = ref(0)
const now = computed(() => deck.value[k.value])
const over = computed(() => deck.value.length > 0 && k.value >= deck.value.length)

function start() {
  deck.value = mix(Math.random, ideasOf(props.school)).slice(0, N)
  k.value = ok.value = 0
  picked.value = null
}
function pick(b: number) {
  if (picked.value !== null) return
  picked.value = b
  if (b === now.value.branch) ok.value++
}
function next() {
  k.value++
  picked.value = null
  if (over.value && ok.value >= N - 1) recordLesson(props.school.id, refOf('mapa'))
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
        <button v-for="(b, i) in school.branches" :key="b.letter" class="btn-ghost" :disabled="picked !== null" :class="picked === null ? '' : i === now.branch ? '!border-teal !bg-teal-soft !opacity-100' : i === picked ? '!border-red !opacity-100' : ''" @click="pick(i)"><b class="text-teal">{{ b.letter }}</b> {{ b.name }}</button>
      </div>
      <template v-if="picked !== null">
        <p class="rounded-xl p-3 text-[15.5px]" :class="picked === now.branch ? 'bg-teal-soft' : 'bg-gold-soft'" role="status"><b>{{ now.title }}.</b> {{ now.why }}</p>
        <button class="btn-primary self-start" @click="next">Seguir</button>
      </template>
    </template>
  </section>
</template>
