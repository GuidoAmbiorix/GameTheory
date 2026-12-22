<script setup lang="ts">
import { computed, ref } from 'vue'
import { RULES, START, consistent, optionsFor, type HiddenRule, type Trial, type Triple } from '../logic/rules246'
import { ruleLevel } from '../logic/levels'
import type { GymResult } from '../records'

const props = defineProps<{ level: number }>()
const emit = defineEmits<{ (e: 'finished', r: GymResult): void }>()
const { tests: max, pool: size } = ruleLevel(props.level)
const pool = RULES.slice(0, size)

const rule = ref<HiddenRule>(pool[0])
const trials = ref<Trial[]>([])
const input = ref<(number | '')[]>(['', '', ''])
const phase = ref<'test' | 'guess' | 'end'>('test')
const options = ref<HiddenRule[]>([])
const picked = ref<HiddenRule | null>(null)

function start() {
  rule.value = pool[Math.floor(Math.random() * pool.length)]
  trials.value = []
  input.value = ['', '', '']
  picked.value = null
  phase.value = 'test'
}
start()

const valid = computed(() => input.value.every((x) => typeof x === 'number' && Number.isInteger(x) && Math.abs(x) <= 999))
const alive = computed(() => consistent(trials.value, pool))
const noes = computed(() => trials.value.filter((t) => !t.ok).length)

function test() {
  if (!valid.value || trials.value.length >= max) return
  const t = [...input.value] as Triple
  trials.value.push({ t, ok: rule.value.test(t) })
  input.value = ['', '', '']
  if (trials.value.length >= max) guess()
}
function guess() {
  options.value = optionsFor(rule.value, trials.value, Math.random, pool)
  phase.value = 'guess'
}
function choose(r: HiddenRule) {
  picked.value = r
  phase.value = 'end'
  const right = r.id === rule.value.id
  // Acertar con varias reglas aún posibles tiene algo de suerte: vale menos estrellas.
  emit('finished', { stars: !right ? 0 : alive.value.length === 1 ? 3 : alive.value.length <= 3 ? 2 : 1, score: alive.value.length, data: { tests: trials.value.length, noes: noes.value }, ref: rule.value.id })
}
</script>

<template>
  <div class="card flex flex-col gap-4 !p-5">
    <p v-if="phase === 'test'">La máquina tiene una regla para tríos de números. <b class="font-mono text-teal">{{ START.join(' · ') }}</b> la cumple. Prueba otros tríos y descubre la regla. Cuando estés seguro, responde: tienes una sola oportunidad.</p>
    <details v-if="phase === 'test'" class="text-[14.5px] text-muted"><summary class="cursor-pointer hover:text-teal">Ver las {{ pool.length }} reglas posibles</summary><ul class="mt-1 list-disc columns-1 pl-5 sm:columns-2"><li v-for="r in pool" :key="r.id">{{ r.text }}</li></ul></details>
    <form v-if="phase === 'test'" class="flex flex-wrap items-center gap-2" @submit.prevent="test">
      <input v-for="k in 3" :key="k" v-model.number="input[k - 1]" type="number" step="1" class="field !w-20 text-center font-mono" :aria-label="`Número ${k}`" />
      <button class="btn-primary" :disabled="!valid">Probar</button>
      <button type="button" class="btn-ghost" :disabled="!trials.length" @click="guess">Ya sé la regla</button>
      <span class="font-mono text-[12px] text-muted">{{ max - trials.length }} pruebas</span>
    </form>
    <ul class="flex flex-wrap gap-2 font-mono text-[14px]">
      <li class="rounded-lg border border-teal/50 bg-teal-soft px-3 py-1 text-teal">{{ START.join(' · ') }} sí</li>
      <li v-for="(x, k) in trials" :key="k" class="rounded-lg border px-3 py-1" :class="x.ok ? 'border-teal/50 bg-teal-soft text-teal' : 'border-red/50 bg-red-soft text-red'">{{ x.t.join(' · ') }} {{ x.ok ? 'sí' : 'no' }}</li>
    </ul>
    <p v-if="phase === 'test' && trials.length >= 3 && noes === 0" class="rounded-xl bg-gold-soft p-3 text-[15px]">Tres «sí» seguidos. ¿Estás probando tríos que <b>cumplen</b> tu idea? Prueba uno que, según tu idea, debería dar «no».</p>
    <template v-if="phase === 'guess'">
      <h2 class="text-xl font-bold">¿Cuál es la regla?</h2>
      <div class="grid gap-2 sm:grid-cols-2"><button v-for="o in options" :key="o.id" class="btn-ghost text-left" @click="choose(o)">{{ o.text }}</button></div>
    </template>
    <template v-if="phase === 'end'">
      <h2 class="text-2xl font-bold" :class="picked?.id === rule.id ? 'text-teal' : 'text-red'">{{ picked?.id === rule.id ? 'Correcto' : 'No era esa' }}</h2>
      <p>La regla: <b>{{ rule.text }}</b>.</p>
      <p v-if="alive.length === 1">Tus pruebas dejaban una sola regla posible: lo demostraste, no lo adivinaste.</p>
      <div v-else>
        <p>Con tus pruebas todavía cabían <b>{{ alive.length }}</b> reglas de {{ pool.length }}<template v-if="picked?.id === rule.id">: acertaste, pero con suerte</template>. Seguían en pie:</p>
        <ul class="mt-1 list-disc pl-5 text-[15px] text-muted"><li v-for="r in alive" :key="r.id">{{ r.text }}</li></ul>
      </div>
      <p class="text-[15px] text-muted">Recibiste {{ noes }} «no» en {{ trials.length }} pruebas. Un «sí» esperado enseña poco; una prueba que podría hundir tu idea enseña mucho.</p>
      <button class="btn-primary self-start" @click="start">Otra regla</button>
    </template>
  </div>
</template>
