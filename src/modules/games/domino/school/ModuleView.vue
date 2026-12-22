<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { XP } from '@/modules/rpg/rules'
import { recordLesson } from '../../records'
import DominoBoard from '../DominoBoard.vue'
import { sameMove, type DMove } from '../rules'
import { makeDrill, type Drill } from './drills'
import { MODULES, PASS, ROUND, moduleById, refOf } from './modules'
import TileRow from './TileRow.vue'

const route = useRoute()
const id = computed(() => String(route.params.module))
const mod = computed(() => moduleById(id.value))
const nextMod = computed(() => MODULES[MODULES.findIndex((m) => m.id === id.value) + 1])

const phase = ref<'learn' | 'drill' | 'end'>('learn')
const step = ref(0)
const drill = shallowRef<Drill | null>(null)
const n = ref(0)
const ok = ref(0)
const result = ref<{ good: boolean; text: string; picked?: number } | null>(null)
watch(id, () => { phase.value = 'learn'; step.value = 0 })
const cur = computed(() => mod.value!.steps[step.value])
const passed = computed(() => ok.value >= PASS)

function begin() {
  phase.value = 'drill'
  n.value = ok.value = 0
  next()
}
function next() {
  if (n.value === ROUND) {
    phase.value = 'end'
    if (passed.value) recordLesson('domino', refOf(id.value))
    return
  }
  const kinds = mod.value!.drills
  drill.value = makeDrill(kinds[n.value % kinds.length])
  n.value++
  result.value = null
}
function answer(i: number) {
  if (result.value) return
  const good = i === drill.value!.answer
  if (good) ok.value++
  result.value = { good, text: drill.value!.why!, picked: i }
}
function play(m: DMove) {
  if (result.value) return
  const good = drill.value!.good!.some((g) => sameMove(g, m))
  if (good) ok.value++
  result.value = { good, text: drill.value!.explain!(m) }
}
</script>

<template>
  <div v-if="mod" class="mx-auto flex w-full max-w-3xl flex-col gap-5">
    <header class="flex flex-col gap-1">
      <RouterLink to="/juegos/domino/escuela" class="eyebrow hover:underline">// escuela de dominó · {{ mod.stage }}</RouterLink>
      <h1 class="text-[clamp(26px,5vw,40px)] font-bold leading-tight">{{ mod.title }}</h1>
      <p class="text-muted">{{ mod.goal }}</p>
    </header>

    <section v-if="phase === 'learn'" class="card flex flex-col gap-5 !p-5" aria-live="polite">
      <div class="flex gap-1.5" aria-hidden="true"><span v-for="(_, i) in mod.steps" :key="i" class="h-1.5 flex-1 rounded-full" :class="i <= step ? 'bg-teal' : 'bg-line'"></span></div>
      <div v-if="cur.tiles" class="mesa rounded-2xl border border-line p-4"><TileRow :tiles="cur.tiles" :chain="cur.chain" /></div>
      <p class="min-h-[84px] text-[18px] leading-relaxed">{{ cur.text }}</p>
      <div class="flex flex-wrap gap-2">
        <button class="btn-ghost" :disabled="!step" @click="step--">Atrás</button>
        <button v-if="step < mod.steps.length - 1" class="btn-primary" @click="step++">Seguir</button>
        <button v-else class="btn-primary" @click="begin">Practicar</button>
        <button v-if="step < mod.steps.length - 1" class="ml-auto font-mono text-[12px] text-muted underline hover:text-teal" @click="begin">ya lo sé, practicar</button>
      </div>
    </section>

    <section v-else-if="phase === 'drill' && drill" class="card flex flex-col gap-4 !p-3 sm:!p-5">
      <div class="flex gap-4 font-mono text-[13px] text-muted"><span>Ejercicio <b class="text-ink">{{ n }} / {{ ROUND }}</b></span><span>Bien <b class="text-teal">{{ ok }}</b></span><span>Meta {{ PASS }}</span></div>
      <h2 class="text-xl font-bold">{{ drill.q }}</h2>
      <div v-if="drill.tiles" class="mesa rounded-2xl border border-line p-4"><TileRow :tiles="drill.tiles" /></div>
      <div v-if="drill.state" class="flex justify-center"><DominoBoard :state="drill.state" :interactive="!drill.options && !result" @move="play" /></div>
      <div v-if="drill.options" class="flex flex-wrap gap-2">
        <button v-for="(o, i) in drill.options" :key="o" class="btn-ghost min-w-[64px] justify-center text-[17px]" :disabled="!!result" :class="!result ? '' : i === drill.answer ? '!border-teal !bg-teal-soft !opacity-100' : i === result.picked ? '!border-red !opacity-100' : ''" @click="answer(i)">{{ o }}</button>
      </div>
      <div v-if="result" class="flex flex-col gap-3 rounded-xl p-4" :class="result.good ? 'bg-teal-soft' : 'bg-gold-soft'" role="status">
        <p><b :class="result.good ? 'text-teal' : 'text-gold'">{{ result.good ? 'Bien.' : 'No es la mejor.' }}</b> {{ result.text }}</p>
        <button class="btn-primary self-start" @click="next">{{ n === ROUND ? 'Ver resultado' : 'Siguiente' }}</button>
      </div>
    </section>

    <section v-else class="panel-hl flex flex-col gap-3 p-5" role="status">
      <h2 class="text-2xl font-bold">{{ ok }} de {{ ROUND }}{{ passed ? ' · módulo dominado' : '' }}</h2>
      <p>{{ passed ? `Esta parte del mapa queda encendida. La primera vez suma ${XP.lesson} XP.` : `Hacen falta ${PASS}. Los ejercicios cambian cada vez: otra ronda enseña más que releer.` }}</p>
      <div class="flex flex-wrap gap-2">
        <button :class="passed ? 'btn-ghost' : 'btn-primary'" @click="begin">Otra ronda</button>
        <button v-if="!passed" class="btn-ghost" @click="phase = 'learn'; step = 0">Repasar la explicación</button>
        <RouterLink v-if="passed && nextMod" :to="`/juegos/domino/escuela/${nextMod.id}`" class="btn-primary">{{ nextMod.title }} →</RouterLink>
        <RouterLink to="/juegos/domino/escuela" class="btn-ghost">Ver el mapa</RouterLink>
      </div>
    </section>
  </div>
  <p v-else class="text-muted">Ese módulo no existe. <RouterLink to="/juegos/domino/escuela" class="text-teal underline">Volver a la escuela</RouterLink></p>
</template>

<style scoped>
.mesa { background: radial-gradient(ellipse at center, #1d4f63, #0d2733 80%); }
</style>
