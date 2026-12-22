<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { XP } from '@/modules/rpg/rules'
import { recordLesson } from '@/modules/games/records'
import { PASS, ROUND, makeDrill, moduleOf, refOf, type Drill } from './types'
import { useSchool } from './registry'

const route = useRoute()
const game = computed(() => String(route.params.game))
const id = computed(() => String(route.params.module))
const { school, missing } = useSchool(() => game.value)
const mod = computed(() => school.value && moduleOf(school.value, id.value))
const nextMod = computed(() => school.value?.modules[school.value.modules.findIndex((m) => m.id === id.value) + 1])
const home = computed(() => `/juegos/${game.value}/escuela`)

const phase = ref<'learn' | 'drill' | 'end'>('learn')
const step = ref(0)
const drill = shallowRef<Drill | null>(null)
const n = ref(0)
const ok = ref(0)
const result = ref<{ good: boolean; text: string; picked?: number } | null>(null)
/** Ejercicio con destello: esperando → visible → tapado. */
const veil = ref<'wait' | 'show' | 'hidden' | null>(null)
let timer = 0
onBeforeUnmount(() => clearTimeout(timer))
watch([game, id], () => { clearTimeout(timer); phase.value = 'learn'; step.value = 0; drill.value = null })
const cur = computed(() => mod.value!.steps[step.value])
const passed = computed(() => ok.value >= PASS)
const recent = new Set<string>()

function begin() {
  phase.value = 'drill'
  n.value = ok.value = 0
  recent.clear()
  next()
}
function next() {
  if (n.value === ROUND) {
    phase.value = 'end'
    if (passed.value) recordLesson(school.value!.id, refOf(id.value))
    return
  }
  const kinds = mod.value!.drills
  const kind = kinds[n.value % kinds.length]
  // Se evita repetir la misma pregunta dentro de una ronda.
  let d = makeDrill(school.value!, kind)
  const key = (x: Drill) => x.q + JSON.stringify(x.fig ?? '')
  for (let k = 0; k < 12 && recent.has(key(d)); k++) d = makeDrill(school.value!, kind)
  recent.add(key(d))
  drill.value = d
  n.value++
  result.value = null
  veil.value = d.flash ? 'wait' : null
}
function flash() {
  veil.value = 'show'
  timer = window.setTimeout(() => (veil.value = 'hidden'), drill.value!.flash)
}
function answer(i: number) {
  if (result.value) return
  const good = i === drill.value!.answer
  if (good) ok.value++
  result.value = { good, text: drill.value!.why!, picked: i }
  if (veil.value) veil.value = 'show'
}
function play(m: unknown) {
  if (result.value || !drill.value?.judge) return
  const r = drill.value.judge(m)
  if (r.good) ok.value++
  result.value = r
}
</script>

<template>
  <div v-if="school && mod" class="mx-auto flex w-full max-w-3xl flex-col gap-5">
    <header class="flex flex-col gap-1">
      <RouterLink :to="home" class="eyebrow hover:underline">// escuela: {{ school.name }} · {{ mod.stage }}</RouterLink>
      <h1 class="text-[clamp(26px,5vw,40px)] font-bold leading-tight">{{ mod.title }}</h1>
      <p class="text-muted">{{ mod.goal }}</p>
    </header>

    <section v-if="phase === 'learn'" class="card flex flex-col gap-5 !p-5" aria-live="polite">
      <div class="flex gap-1.5" aria-hidden="true"><span v-for="(_, i) in mod.steps" :key="i" class="h-1.5 flex-1 rounded-full" :class="i <= step ? 'bg-teal' : 'bg-line'"></span></div>
      <div v-if="cur.fig" class="flex justify-center"><component :is="school.Figure" :key="step" :fig="cur.fig" /></div>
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
      <h2 class="text-xl font-bold">{{ drill.q.replace(/ %/g, '\u00a0%') }}</h2>
      <button v-if="veil === 'wait'" class="btn-primary self-start" @click="flash">Mostrar</button>
      <div v-if="drill.fig && veil !== 'wait'" class="flex justify-center" :class="veil === 'hidden' ? 'invisible' : ''"><component :is="school.Figure" :key="n" :fig="drill.fig" :interactive="!!drill.judge && !result" @move="play" /></div>
      <div v-if="drill.options && (!veil || veil === 'hidden' || result)" class="flex flex-wrap gap-2">
        <button v-for="(o, i) in drill.options" :key="o" class="btn-ghost min-w-[64px] justify-center text-left text-[16px]" :disabled="!!result" :class="!result ? '' : i === drill.answer ? '!border-teal !bg-teal-soft !opacity-100' : i === result.picked ? '!border-red !opacity-100' : ''" @click="answer(i)">{{ o }}</button>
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
        <RouterLink v-if="passed && nextMod" :to="`${home}/${nextMod.id}`" class="btn-primary">{{ nextMod.title }} →</RouterLink>
        <RouterLink :to="home" class="btn-ghost">Ver el mapa</RouterLink>
      </div>
    </section>
  </div>
  <p v-else-if="missing || school" class="text-muted">Ese módulo no existe. <RouterLink to="/juegos/escuelas" class="text-teal underline">Ver todas las escuelas</RouterLink></p>
  <p v-else class="font-mono text-[13px] text-teal">&gt; abriendo el módulo…</p>
</template>
