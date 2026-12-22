<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { compareDays, summarizeReactions } from '../logic/stats'
import { gymRows, type GymResult } from '../records'

defineProps<{ level: number }>()
const emit = defineEmits<{ (e: 'finished', r: GymResult): void }>()

const sleep = ref(7)
const fog = ref<number | null>(null)
const moved = ref<boolean | null>(null)
const dur = ref(180)
const phase = ref<'form' | 'wait' | 'go' | 'shown' | 'end'>('form')
const shown = ref('')
const left = ref(0)
const res = ref({ median: 0, lapses: 0, falseStarts: 0, n: 0 })
let rts: number[] = []
let early = 0
let endAt = 0
let goAt = 0
let timer = 0
let raf = 0
onBeforeUnmount(() => { clearTimeout(timer); cancelAnimationFrame(raf) })

const rows = useLive(() => gymRows('niebla'), [])
const same = computed(() => rows.value.filter((r) => r.data?.dur === dur.value && r.score !== undefined))
const bySleep = computed(() => compareDays(same.value, (r) => r.score!, (r) => (r.data!.sleep ?? 0) >= 7))
const byMove = computed(() => compareDays(same.value, (r) => r.score!, (r) => r.data!.moved === 1))

function start() {
  aborted.value = false
  rts = []
  early = 0
  endAt = performance.now() + dur.value * 1000
  wait()
}
function wait() {
  if (performance.now() >= endAt) return end()
  left.value = Math.ceil((endAt - performance.now()) / 1000)
  phase.value = 'wait'
  timer = window.setTimeout(() => {
    phase.value = 'go'
    raf = requestAnimationFrame((t) => {
      goAt = t
      // Sin respuesta en 3 s: cuenta como lapso y sigue.
      timer = window.setTimeout(() => done(3000), 3000)
    })
  }, 1000 + Math.random() * 3000)
}
function press(at: number) {
  if (phase.value === 'wait') {
    clearTimeout(timer)
    early++
    shown.value = 'Muy pronto'
    phase.value = 'shown'
    timer = window.setTimeout(wait, 800)
  } else if (phase.value === 'go' && goAt) done(at - goAt)
}
function done(ms: number) {
  clearTimeout(timer)
  goAt = 0
  // Menos de 100 ms no es reacción: es anticipación.
  if (ms < 100) { early++; shown.value = 'Muy pronto' }
  else { rts.push(ms); shown.value = `${Math.round(ms)} ms` }
  phase.value = 'shown'
  timer = window.setTimeout(wait, 700)
}
function end() {
  res.value = summarizeReactions(rts, early)
  phase.value = 'end'
  emit('finished', { result: 'done', score: res.value.median, data: { sleep: sleep.value, fog: fog.value ?? 0, moved: moved.value ? 1 : 0, dur: dur.value, lapses: res.value.lapses, early } })
}
function onKey(e: KeyboardEvent) {
  if (e.code !== 'Space' || e.repeat || !['wait', 'go', 'shown'].includes(phase.value)) return
  e.preventDefault()
  press(e.timeStamp)
}
/** Con la pestaña oculta el navegador frena los relojes: la medida no valdría y se anula. */
const aborted = ref(false)
function onHide() {
  if (!document.hidden || !['wait', 'go', 'shown'].includes(phase.value)) return
  clearTimeout(timer)
  cancelAnimationFrame(raf)
  goAt = 0
  aborted.value = true
  phase.value = 'form'
}
onMounted(() => document.addEventListener('visibilitychange', onHide))
onBeforeUnmount(() => document.removeEventListener('visibilitychange', onHide))
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
const FOG = ['Muy claro', 'Claro', 'Normal', 'Nublado', 'Muy nublado']
</script>

<template>
  <div class="flex flex-col gap-4">
    <div v-if="phase === 'form'" class="card flex flex-col gap-4 !p-5">
      <p v-if="aborted" class="rounded-xl bg-gold-soft p-3 text-[15px]">La prueba se anuló porque saliste de la pestaña. Repítela sin interrupciones.</p>
      <label class="flex flex-wrap items-center gap-3"><span class="w-full font-bold sm:w-auto">Horas dormidas anoche</span><input v-model.number="sleep" type="range" min="0" max="12" step="0.5" class="min-w-0 flex-1 accent-[#a3e635]" /><b class="w-14 text-right font-mono text-teal">{{ String(sleep).replace('.', ',') }} h</b></label>
      <div class="flex flex-col gap-2"><span class="font-bold">¿Cómo sientes la mente ahora?</span>
        <div class="flex flex-wrap gap-2"><button v-for="(f, k) in FOG" :key="f" class="btn-ghost !py-1.5 text-[14px]" :class="fog === k + 1 ? '!border-teal !bg-teal-soft !text-teal' : ''" :aria-pressed="fog === k + 1" @click="fog = k + 1">{{ f }}</button></div></div>
      <div class="flex flex-col gap-2"><span class="font-bold">¿Hiciste ejercicio en las últimas 24 horas?</span>
        <div class="flex gap-2"><button v-for="o in [true, false]" :key="String(o)" class="btn-ghost !py-1.5 text-[14px]" :class="moved === o ? '!border-teal !bg-teal-soft !text-teal' : ''" :aria-pressed="moved === o" @click="moved = o">{{ o ? 'Sí' : 'No' }}</button></div></div>
      <div class="flex flex-col gap-2"><span class="font-bold">Duración de la prueba</span>
        <div class="flex flex-wrap gap-2"><button v-for="d in [180, 60]" :key="d" class="btn-ghost !py-1.5 text-[14px]" :class="dur === d ? '!border-teal !bg-teal-soft !text-teal' : ''" :aria-pressed="dur === d" @click="dur = d">{{ d === 180 ? '3 minutos (más fiable)' : '1 minuto (orientativa)' }}</button></div></div>
      <p class="text-[15px] text-muted">Cuando el panel se encienda, toca o pulsa espacio lo antes posible. No te adelantes.</p>
      <button class="btn-primary self-start" :disabled="fog === null || moved === null" @click="start">Empezar</button>
    </div>
    <button v-else-if="phase !== 'end'" type="button" class="grid h-[min(56vh,420px)] w-full touch-manipulation select-none place-items-center rounded-2xl border-2 font-mono text-3xl font-bold" :class="phase === 'go' ? 'border-teal bg-teal text-bg' : 'border-line bg-surface text-muted'" @pointerdown.prevent="press($event.timeStamp)" @keydown.enter.prevent>
      <span class="flex flex-col items-center gap-2">{{ phase === 'go' ? '¡YA!' : phase === 'shown' ? shown : '…' }}<span class="text-[12px] font-normal">{{ left }} s</span></span>
    </button>
    <div v-else class="card flex flex-col gap-3 !p-5">
      <h2 class="text-2xl font-bold">{{ res.median }} ms de reacción mediana</h2>
      <p>{{ res.lapses }} lapsos (355 ms o más) en {{ res.n }} respuestas y {{ res.falseStarts }} salidas en falso. Muchos lapsos suelen acompañar al sueño insuficiente. El aparato también suma milisegundos.</p>
      <button class="btn-ghost self-start" @click="phase = 'form'">Volver</button>
    </div>
    <div v-if="phase === 'form' || phase === 'end'" class="card flex flex-col gap-3 !p-5">
      <h3 class="text-lg font-bold">Qué te despeja a ti</h3>
      <p v-if="!bySleep && !byMove" class="text-[15px] text-muted">Hacen falta al menos 3 chequeos con y 3 sin cada condición (7 horas o más de sueño, ejercicio). Llevas {{ same.length }} de esta duración. Hazlo a la misma hora.</p>
      <p v-if="bySleep">Con 7 h o más de sueño: <b class="font-mono text-teal">{{ bySleep.yes }} ms</b> ({{ bySleep.nYes }}). Con menos: <b class="font-mono text-gold">{{ bySleep.no }} ms</b> ({{ bySleep.nNo }}).</p>
      <p v-if="byMove">Con ejercicio: <b class="font-mono text-teal">{{ byMove.yes }} ms</b> ({{ byMove.nYes }}). Sin ejercicio: <b class="font-mono text-gold">{{ byMove.no }} ms</b> ({{ byMove.nNo }}).</p>
      <p v-if="bySleep || byMove" class="text-[14px] text-muted">Es una pista, no una prueba: con pocos días, la diferencia puede ser azar.</p>
      <p class="border-t border-line pt-3 text-[14.5px] text-muted"><b class="text-ink">Los juegos no curan la niebla.</b> Puede venir de poco sueño, apnea, tiroides, falta de B12 o hierro, depresión, ansiedad o medicamentos. Consulta a un médico si dura semanas, empeora o te impide funcionar. Si aparece de golpe con confusión, debilidad, entumecimiento o dificultad para hablar, busca atención de urgencia.</p>
    </div>
  </div>
</template>
