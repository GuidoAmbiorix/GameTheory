<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { IconPlayerPlay, IconPlayerStop } from '@tabler/icons-vue'
import { recordLesson } from '@/modules/games/records'
import { XP } from '@/modules/rpg/rules'
import MangaPanel from '../components/MangaPanel.vue'
import SayButton from '../components/SayButton.vue'
import VoiceNote from '../components/VoiceNote.vue'
import { lessonsOf, phrasesOf } from '../course'
import { gameOf } from '../courses'
import { shuffle } from '../games/logic'
import { hasVoice, speak, stopSpeaking } from '../speak'
import { useCourse, useRoman } from '../useCourse'

const route = useRoute()
const { id, course, missing, state } = useCourse()
const roman = useRoman()
const lesson = computed(() => course.value && lessonsOf(course.value).find((l) => l.id === route.params.lesson))
const lines = computed(() => (lesson.value ? phrasesOf(lesson.value) : []))
const others = computed(() => lines.value.map((l) => l.who).filter((w) => w && w !== 'Tú'))
/** Con quién hablas en esta viñeta: quien habla, o el último que habló. */
const partner = (i: number) => {
  const who = lines.value[i].who
  return who && who !== 'Tú' ? who : lines.value.slice(0, i).reverse().find((l) => l.who && l.who !== 'Tú')?.who ?? others.value[0]
}

const STEPS = ['Escucha', 'Repite', 'Decide', 'Lee'] as const
const step = ref(0)
const opened = ref(new Set<number>())
const slot = ref(0)
const at = ref(0)
const chosen = ref<string | null>(null)
const showHelp = ref(false)
const finished = ref(false)
const playing = ref(-1)
let run = 0

const options = computed(() => (lesson.value ? shuffle(lesson.value.check.options) : []))
const right = computed(() => lesson.value?.check.options[0].t)

function stop() {
  run++
  playing.value = -1
  stopSpeaking()
}
async function playAll() {
  if (playing.value >= 0) return stop()
  const mine = ++run
  for (let i = 0; i < lines.value.length; i++) {
    playing.value = i
    await speak(lines.value[i].t, course.value!.voice)
    if (mine !== run) return
    await new Promise((r) => setTimeout(r, 500))
    if (mine !== run) return
  }
  playing.value = -1
}
function tap(i: number) {
  stop()
  const s = new Set(opened.value)
  if (!s.delete(i)) s.add(i)
  opened.value = s
  if (s.has(i)) speak(lines.value[i].t, course.value!.voice)
}
function go(n: number) {
  stop()
  step.value = n
  at.value = 0
  showHelp.value = false
  window.scrollTo?.({ top: 0 })
}
function pickSlot(i: number) {
  slot.value = i
  speak(lines.value[i].t, course.value!.voice)
}
async function finish() {
  stop()
  await recordLesson(gameOf(id.value), lesson.value!.id)
  finished.value = true
}
watch(() => route.params.lesson, () => {
  go(0)
  opened.value = new Set()
  slot.value = 0
  chosen.value = null
  finished.value = false
})
onBeforeUnmount(stop)
</script>

<template>
  <article v-if="course && lesson" class="mx-auto flex w-full max-w-[860px] flex-col gap-6">
    <header class="flex flex-col gap-2">
      <RouterLink :to="`/idiomas/${id}`" class="self-start text-[15px] text-teal underline underline-offset-4">{{ course.name }}</RouterLink>
      <h1 class="text-[clamp(28px,5vw,42px)]">{{ lesson.title }}</h1>
      <p class="lede">{{ lesson.can }}</p>
    </header>

    <section v-if="finished" class="panel-hl flex flex-col items-start gap-4 p-6" role="status">
      <h2 class="text-2xl">Lección terminada</h2>
      <p>Ganaste {{ XP.lesson }} XP la primera vez. Sus frases ya están en tus tarjetas: dilas hoy mismo para que se queden.</p>
      <div class="flex flex-wrap gap-2">
        <RouterLink :to="`/idiomas/${id}/tarjetas`" class="btn-primary">Repasar tarjetas</RouterLink>
        <RouterLink v-if="state?.next && state.next.id !== lesson.id" :to="`/idiomas/${id}/leccion/${state.next.id}`" class="btn-ghost">Sigue: {{ state.next.title }}</RouterLink>
        <RouterLink :to="`/idiomas/${id}/juegos`" class="btn-ghost">Jugar</RouterLink>
      </div>
    </section>

    <template v-else>
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <ol class="flex flex-wrap gap-1" aria-label="Pasos">
          <li v-for="(s, i) in STEPS" :key="s"><button type="button" class="rounded px-3 py-1.5 text-[15px]" :class="step === i ? 'bg-teal-soft font-semibold text-teal' : 'text-muted hover:text-ink'" :aria-current="step === i ? 'step' : undefined" @click="go(i)">{{ i + 1 }}. {{ s }}</button></li>
        </ol>
        <label class="flex items-center gap-2 text-[15px] text-muted"><input v-model="roman" type="checkbox" class="accent-[rgb(var(--gt-teal))]" /> Pronunciación</label>
      </div>
      <VoiceNote :course="course" />

      <!-- 1. Escucha -->
      <section v-if="step === 0" class="flex flex-col gap-5">
        <template v-if="lesson.frame">
          <p>Una sola estructura y muchas frases. Cambia la pieza y escucha cómo queda.</p>
          <MangaPanel :line="lines[slot]" :place="lesson.place" :lang="course.voice" open active @tap="speak(lines[slot].t, course.voice)" />
          <div class="flex flex-wrap gap-2" role="group" aria-label="Piezas del patrón">
            <button v-for="(s, i) in lesson.slots" :key="s.t" type="button" class="btn-ghost flex-col !items-start !gap-0" :class="slot === i ? '!border-teal !text-teal' : ''" :aria-pressed="slot === i" @click="pickSlot(i)">
              <span :lang="course.voice" class="text-[17px]">{{ s.t }}</span><span class="text-[13.5px] font-normal text-muted">{{ s.es }}</span>
            </button>
          </div>
        </template>
        <template v-else>
          <div class="flex flex-wrap items-center gap-3">
            <button v-if="hasVoice(course.voice)" type="button" class="btn-primary" @click="playAll"><component :is="playing >= 0 ? IconPlayerStop : IconPlayerPlay" :size="18" />{{ playing >= 0 ? 'Parar' : 'Oír todo' }}</button>
            <p class="text-muted">¿Qué crees que pasa? Toca una viñeta para comprobarlo.</p>
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <MangaPanel v-for="(l, i) in lines" :key="i" :line="l" :place="lesson.place" :lang="course.voice" :other="partner(i)" :active="playing === i" :open="opened.has(i)" :cat="/モチ|ねこ|猫/.test(l.t)" @tap="tap(i)" />
          </div>
        </template>
        <button type="button" class="btn-primary self-start" @click="go(1)">Ahora dilo tú</button>
      </section>

      <!-- 2. Repite -->
      <section v-else-if="step === 1" class="flex flex-col gap-5">
        <p>Dila en voz alta a la vez que la voz, copiando la melodía. No importa si te atrasas un poco.</p>
        <div class="card flex min-h-[230px] flex-col items-center justify-center gap-2 !p-6 text-center">
          <span class="text-[clamp(24px,6vw,34px)] font-semibold leading-snug" :lang="course.voice">{{ lines[at].t }}</span>
          <span v-if="roman" class="text-lg text-muted">{{ lines[at].r }}</span>
          <span>{{ lines[at].es }}</span>
          <div class="mt-3 flex flex-wrap justify-center gap-2">
            <SayButton :text="lines[at].t" :lang="course.voice" label="Oír" />
            <SayButton :text="lines[at].t" :lang="course.voice" slow label="Despacio" />
          </div>
        </div>
        <div class="flex items-center justify-between gap-3">
          <button type="button" class="btn-ghost" :disabled="at === 0" @click="at--">Anterior</button>
          <span class="tabular-nums text-muted">{{ at + 1 }} de {{ lines.length }}</span>
          <button type="button" class="btn-primary" @click="at < lines.length - 1 ? at++ : go(2)">Ya la dije</button>
        </div>
        <div v-if="lesson.words.length" class="flex flex-col">
          <h2 class="mb-2 text-xl">Palabras</h2>
          <div v-for="w in lesson.words" :key="w.t" class="flex items-center gap-3 border-t border-line py-2">
            <SayButton :text="w.t" :lang="course.voice" />
            <span class="flex min-w-0 flex-col"><span><b :lang="course.voice" class="text-lg">{{ w.t }}</b><span v-if="roman" class="ml-2 text-muted">{{ w.r }}</span></span><span class="text-[15.5px]">{{ w.es }}</span></span>
          </div>
        </div>
      </section>

      <!-- 3. Decide -->
      <section v-else-if="step === 2" class="flex flex-col gap-5">
        <p class="soft-box bg-teal-soft">{{ lesson.tip }}</p>
        <h2 class="text-2xl">{{ lesson.check.q }}</h2>
        <div class="flex flex-col gap-2">
          <button v-for="o in options" :key="o.t" type="button" class="btn-ghost flex-col !items-start !gap-0 !py-3 text-left" :disabled="chosen !== null" :class="chosen !== null && o.t === right ? '!border-teal !text-teal !opacity-100' : chosen === o.t ? '!border-red !text-red !opacity-100' : ''" @click="chosen = o.t">
            <span class="text-lg" :lang="course.voice">{{ o.t }}</span><span v-if="roman && o.r" class="text-[14.5px] font-normal text-muted">{{ o.r }}</span>
          </button>
        </div>
        <div v-if="chosen !== null" class="flex flex-col items-start gap-4" role="status">
          <p><b>{{ chosen === right ? 'Exacto.' : 'Todavía no.' }}</b> {{ lesson.check.why }}</p>
          <button type="button" class="btn-primary" @click="go(3)">Leer sin ayuda</button>
        </div>
      </section>

      <!-- 4. Lee -->
      <section v-else class="flex flex-col gap-5">
        <p>Las mismas frases, ya sin pronunciación. Lee lo que puedas: reconocer unas pocas letras ya es avanzar.</p>
        <div class="paper flex flex-col gap-3 rounded bg-surface p-5 sm:p-7">
          <p v-for="(l, i) in lines" :key="i" class="flex flex-col">
            <span class="text-[clamp(20px,5vw,25px)] leading-relaxed" :lang="course.voice">{{ l.t }}</span>
            <span v-if="showHelp" class="text-[15.5px] text-muted">{{ l.r }} · {{ l.es }}</span>
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn-ghost" :aria-pressed="showHelp" @click="showHelp = !showHelp">{{ showHelp ? 'Esconder la ayuda' : 'Ver la ayuda' }}</button>
          <button type="button" class="btn-primary" @click="finish">Terminar la lección</button>
        </div>
      </section>
    </template>
  </article>
  <div v-else-if="missing || course" class="flex flex-col items-start gap-4"><h1 class="text-3xl">Esa lección no existe</h1><RouterLink to="/especializacion/idiomas" class="btn-ghost">Ver los idiomas</RouterLink></div>
  <p v-else class="text-muted">Abriendo la lección…</p>
</template>
