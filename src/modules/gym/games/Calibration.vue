<script setup lang="ts">
import { computed, ref } from 'vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { LEVELS, brier, pickQuestions, table, toData, type Answer } from '../logic/calibration'
import { calibrationGoal } from '../logic/levels'
import type { Question } from '../logic/questions'
import { gymRows, type GymResult } from '../records'

const props = defineProps<{ level: number }>()
const goal = calibrationGoal(props.level)
const emit = defineEmits<{ (e: 'finished', r: GymResult): void }>()

const qs = ref<Question[]>([])
const k = ref(0)
const side = ref<boolean | null>(null)
const conf = ref<number | null>(null)
const answers = ref<Answer[]>([])
const phase = ref<'intro' | 'ask' | 'why' | 'end'>('intro')
const q = computed(() => qs.value[k.value])
const last = computed(() => answers.value[answers.value.length - 1])
const total = computed(() => brier(answers.value))
const comma = (n: number) => n.toFixed(2).replace('.', ',')

const all = useLive(async () => table((await gymRows('calibracion')).map((r) => r.data ?? {})), [])

async function start() {
  const seen = (await gymRows('calibracion')).flatMap((r) => r.ref.split(',').filter(Boolean))
  qs.value = pickQuestions(seen)
  k.value = 0
  answers.value = []
  next()
}
function next() {
  side.value = null
  conf.value = null
  phase.value = 'ask'
}
function confirm() {
  if (side.value === null || conf.value === null) return
  answers.value.push({ id: q.value.id, conf: conf.value, ok: side.value === q.value.truth })
  phase.value = 'why'
}
function advance() {
  if (k.value + 1 < qs.value.length) {
    k.value++
    return next()
  }
  phase.value = 'end'
  emit('finished', { stars: total.value < goal * 0.6 ? 3 : total.value < goal * 0.8 ? 2 : total.value < goal ? 1 : 0, score: Math.round(total.value * 1000) / 1000, data: toData(answers.value), ref: answers.value.map((a) => a.id).join(',') })
}
const reading = (r: { conf: number; hit: number | null; n: number }) => (r.n < 10 ? 'pocos datos' : r.hit! < r.conf - 10 ? 'exceso de confianza' : r.hit! > r.conf + 10 ? 'te falta confianza' : 'calibrado')
</script>

<template>
  <div class="card flex flex-col gap-4 !p-5">
    <template v-if="phase === 'intro'">
      <p>Diez afirmaciones. Decide si son verdaderas o falsas y di qué tan seguro estás: 50 % es una moneda al aire, 100 % es que apostarías todo.</p>
      <p class="text-[14px] text-muted">Se mide con el puntaje Brier: 0 es perfecto y decir siempre 50 % da 0,25. Estar seguro y fallar cuesta mucho. Meta: menos de {{ comma(goal) }}.</p>
      <button class="btn-primary self-start" @click="start">Empezar</button>
    </template>
    <template v-else-if="phase !== 'end' && q">
      <span class="font-mono text-[12px] text-muted">{{ k + 1 }} / {{ qs.length }}</span>
      <h2 class="text-xl font-bold sm:text-2xl">{{ q.text }}</h2>
      <template v-if="phase === 'ask'">
        <div class="grid grid-cols-2 gap-2">
          <button v-for="o in [true, false]" :key="String(o)" class="btn-ghost justify-center" :class="side === o ? '!border-teal !bg-teal-soft !text-teal' : ''" :aria-pressed="side === o" @click="side = o">{{ o ? 'Verdadero' : 'Falso' }}</button>
        </div>
        <div class="grid grid-cols-3 gap-2 sm:grid-cols-6" role="group" aria-label="Confianza">
          <button v-for="c in LEVELS" :key="c" class="btn-ghost justify-center font-mono" :class="conf === c ? '!border-teal !bg-teal-soft !text-teal' : ''" :aria-pressed="conf === c" @click="conf = c">{{ c }} %</button>
        </div>
        <p v-if="conf !== null && conf >= 90" class="text-[15px] text-gold">Antes de confirmar: ¿qué razón habría para que estuvieras equivocado?</p>
        <button class="btn-primary self-start" :disabled="side === null || conf === null" @click="confirm">Confirmar</button>
      </template>
      <template v-else>
        <p class="rounded-xl p-3" :class="last.ok ? 'bg-teal-soft' : 'bg-red-soft'"><b :class="last.ok ? 'text-teal' : 'text-red'">{{ last.ok ? 'Acertaste' : 'Fallaste' }} con {{ last.conf }} %.</b> Es {{ q.truth ? 'verdadero' : 'falso' }}. {{ q.why }}</p>
        <button class="btn-primary self-start" @click="advance">Seguir</button>
      </template>
    </template>
    <template v-else>
      <h2 class="text-2xl font-bold">Brier {{ comma(total) }} · {{ answers.filter((a) => a.ok).length }} de {{ answers.length }}</h2>
      <p>{{ total < goal ? 'Meta cumplida: tu confianza informó de verdad.' : total < 0.25 ? 'Apenas mejor que decir siempre 50 %.' : 'Peor que decir siempre 50 %: tu confianza fue mayor que tus aciertos.' }}</p>
      <button class="btn-primary self-start" @click="start">Otras diez</button>
    </template>
    <div v-if="all.length && (phase === 'intro' || phase === 'end')" class="overflow-x-auto border-t border-line pt-3">
      <h3 class="mb-2 font-bold">Tu calibración acumulada</h3>
      <table class="w-full text-left font-mono text-[13px]">
        <thead class="text-muted"><tr><th>Dijiste</th><th>Acertaste</th><th>Veces</th><th>Lectura</th></tr></thead>
        <tbody><tr v-for="r in all" :key="r.conf" class="border-t border-line"><td class="py-1">{{ r.conf }} %</td><td>{{ r.hit }} %</td><td>{{ r.n }}</td><td class="text-muted">{{ reading(r) }}</td></tr></tbody>
      </table>
    </div>
  </div>
</template>
