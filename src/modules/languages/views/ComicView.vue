<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { db } from '@/db/database'
import { recordLesson } from '@/modules/games/records'
import { dayOf } from '@/modules/shared/day'
import { useLive } from '@/modules/shared/composables/useLive'
import ComicArt from '../components/ComicArt.vue'
import ComicGate from '../components/ComicGate.vue'
import KanaText from '../components/KanaText.vue'
import { isGate, lookup, seenBefore, SIGNS, tokens, type Choice } from '../comic'
import { artOf } from '../comicArt'
import { gameOf, saveGrade } from '../courses'
import { speak, stopSpeaking } from '../speak'
import { useCourse } from '../useCourse'
import { useMotion } from '../useMotion'

// Una sola lectura de arriba abajo. La historia se detiene solo cuando te toca trazar, leer o decidir.
const HELPED = 2
/** Pensamientos de An: en el guion llevan esta marca; aquí, su propio color. */
const AN = '(An) '
const route = useRoute()
const motion = useMotion()
const { id, course, missing } = useCourse()
const comic = computed(() => course.value?.comic)
const chapter = computed(() => comic.value?.chapters.find((c) => c.id === route.params.chapter))
const next = computed(() => comic.value?.chapters.find((c) => c.n === (chapter.value?.n ?? 0) + 1))
const lang = computed(() => course.value?.voice ?? '')
const letters = computed(() => course.value?.letters.flatMap((d) => d.items) ?? [])
const sounds = computed(() => new Map(letters.value.map((x) => [x.t, x.r])))
const words = computed(() => comic.value?.chapters.filter((c) => c.n <= (chapter.value?.n ?? 0)).reverse().flatMap((c) => c.words) ?? [])
const fresh = computed(() => new Set(chapter.value?.words.map((w) => w.t)))
const seen = computed(() => seenBefore(chapter.value?.panels ?? []))
const animated = computed(() => !!comic.value && !!chapter.value?.panels.some((p) => artOf(comic.value!.id, chapter.value!.n, p.art).video))

const letterId = (t: string) => `${id.value}:letra:${t}`
const known = useLive(async () => {
  const pre = letterId('')
  return new Set((await db.reviews.toArray()).filter((r) => r.box >= 2 && r.id.startsWith(pre)).map((r) => r.id.slice(pre.length)))
}, new Set<string>(), () => id.value)

const passed = ref(new Set<number>())
const chosen = ref<Choice | null>(null)
const missed = ref(new Set<string>())
const opened = ref(new Set<string>())
const finished = ref(false)
const lastTrace = computed(() => chapter.value?.panels.filter((p) => p.trace).pop()?.n)
const stop = computed(() => chapter.value?.panels.find((p) => isGate(p) && !passed.value.has(p.n)))
const panels = computed(() => chapter.value?.panels.slice(0, stop.value?.n) ?? [])

function pass(n: number) {
  passed.value = new Set(passed.value).add(n)
  if (!stop.value) finish()
}
function choose(n: number, c: Choice) {
  chosen.value = c
  speak(c.t, lang.value)
  pass(n)
}
/** Tocar un globo: se oye y muestra lo que dice. */
function tap(k: string, t: string) {
  const s = new Set(opened.value)
  if (!s.delete(k)) {
    s.add(k)
    speak(t, lang.value)
  }
  opened.value = s
}
const wordsOf = (t: string) => [...new Set(tokens(t).filter((x) => x.word).flatMap((x) => lookup(x.t, words.value)))]
/** La ayuda acompaña a una palabra nueva las primeras veces. Las de capítulos anteriores ya son tuyas. */
const helpIn = (panel: number, open: boolean) => (word: string) => open || ((seen.value[panel - 1]?.get(word) ?? 0) < HELPED && lookup(word, words.value).some((w) => fresh.value.has(w.t)))

async function finish() {
  if (finished.value) return
  finished.value = true
  const today = dayOf(new Date())
  // Las letras que salen por regla solo cuentan si las leíste de verdad.
  const asked = chapter.value!.panels.map((p) => p.read?.t ?? '').join(' ')
  const text = chapter.value!.panels.flatMap((p) => p.lines.map((l) => l.t)).join(' ')
  const mine = chapter.value!.letters.filter((x) => !chapter.value!.rule.includes(x) || asked.includes(x))
  // Las de antes se afianzan leyéndolas otra vez dentro de la historia.
  const old = (await db.reviews.toArray()).filter((r) => r.id.startsWith(letterId(''))).map((r) => r.id.slice(letterId('').length)).filter((t) => !chapter.value!.letters.includes(t) && text.includes(t))
  for (const t of [...mine, ...old]) {
    // Releer el capítulo el mismo día no debe adelantar el repaso.
    const row = await db.reviews.get(letterId(t))
    if (!row || row.due <= today) await saveGrade(letterId(t), [...missed.value].some((w) => w.includes(t)) ? 'no' : 'bien')
  }
  await recordLesson(gameOf(id.value), chapter.value!.id)
}
function restart() {
  stopSpeaking()
  passed.value = new Set()
  chosen.value = null
  missed.value = new Set()
  opened.value = new Set()
  finished.value = false
  window.scrollTo?.({ top: 0 })
}
watch(() => route.params.chapter, restart)
onBeforeUnmount(stopSpeaking)
</script>

<template>
  <article v-if="course && comic && chapter" class="min-h-screen bg-black text-[#e9e4da]">
    <div class="mx-auto flex w-full max-w-[640px] flex-col">
    <RouterLink :to="`/idiomas/${id}`" class="min-h-11 self-start px-5 pt-4 text-[15px] text-[#b9b0a3] underline underline-offset-4">Salir</RouterLink>
    <header class="flex flex-col items-center gap-2 px-5 pb-14 pt-10 text-center">
      <p class="text-[#b9b0a3]">{{ comic.title }}</p>
      <h1 class="text-[clamp(38px,11vw,58px)]">{{ chapter.title }}</h1>
      <p class="text-[#b9b0a3]">Capítulo {{ chapter.n }}</p>
      <label v-if="animated" class="mt-2 flex items-center gap-2 text-[15px] text-[#b9b0a3]"><input v-model="motion" type="checkbox" class="accent-[#d8382b]" /> Animación</label>
    </header>

    <section v-for="p in panels" :key="`${chapter.id}-${p.n}`" class="flex flex-col">
      <div v-if="p.notes.length" class="flex flex-col gap-5 px-7 py-10 text-center text-[18px] leading-relaxed"><p v-for="(t, i) in p.notes" :key="i" :class="{ 'text-[#a9cbe6]': t.startsWith(AN) }"><b v-if="t.startsWith(AN) && !p.notes[i - 1]?.startsWith(AN)" class="block text-[14px]">An</b>{{ t.replace(AN, '') }}</p></div>
      <div v-if="p.art === '-'" class="h-[34vh]" role="img" :aria-label="p.scene" />
      <ComicArt v-else :scene="p.scene" :crop="p.crop" v-bind="artOf(comic.id, chapter.n, p.art)" />
      <div v-if="p.lines.length" class="relative z-10 -mt-9 flex flex-col gap-3 px-4 pb-5">
        <button v-for="(l, i) in p.lines" :key="i" type="button" class="flex max-w-[88%] flex-col rounded-[28px] bg-[#fbf8f1] px-6 py-3 text-left text-[#1d1813]" :class="l.who === 'Rei' ? 'self-end' : 'self-start'" :aria-expanded="opened.has(`${p.n}-${i}`)" :aria-label="`${l.who}: ${l.t}. Tocar para oír y entender`" @click="tap(`${p.n}-${i}`, l.t)">
          <span :lang="lang" class="text-[clamp(27px,7.5vw,36px)] font-semibold leading-[1.75]"><KanaText :text="l.t" :sounds="sounds" :words="words" :known="known" :help="helpIn(p.n, opened.has(`${p.n}-${i}`))" /></span>
          <span v-if="opened.has(`${p.n}-${i}`)" class="flex flex-col pb-1 text-[15.5px]">
            <b>{{ l.es }}</b>
            <span v-for="w in wordsOf(l.t)" :key="w.t" class="text-[#6d6152]"><span :lang="lang">{{ w.t }}</span>, {{ w.r }}: {{ w.es }}</span>
          </span>
        </button>
      </div>
      <ComicGate v-if="isGate(p)" :panel="p" :letters="[...letters, ...SIGNS]" :rule="p.n === lastTrace ? chapter.rule : []" :lang="lang" :passed="passed.has(p.n)" :chosen="p.choice ? chosen : null" @pass="pass(p.n)" @miss="(w) => (missed = new Set([...missed, w]))" @choose="(c) => choose(p.n, c)" />
    </section>

    <footer v-if="!stop" class="flex flex-col items-center gap-5 px-6 py-14 text-center">
      <p v-if="!next" class="text-lg">Continuará.</p>
      <RouterLink v-else :to="`/idiomas/${id}/manhwa/${next.id}`" class="rounded-full border-2 border-[#d8382b] px-7 py-3 text-lg font-semibold hover:bg-[#d8382b]/25">Capítulo {{ next.n }}: {{ next.title }}</RouterLink>
      <p class="flex gap-6 text-[15px] text-[#b9b0a3]"><button type="button" class="min-h-9 underline underline-offset-4" @click="restart">Leer otra vez</button><RouterLink :to="`/idiomas/${id}`" class="grid min-h-9 place-items-center underline underline-offset-4">Salir</RouterLink></p>
    </footer>
    </div>
  </article>
  <div v-else-if="missing || course" class="flex flex-col items-start gap-4 p-6"><h1 class="text-3xl">Ese capítulo no existe</h1><RouterLink :to="`/idiomas/${id}`" class="btn-ghost">Volver al curso</RouterLink></div>
  <p v-else class="p-6 text-muted">Abriendo el capítulo…</p>
</template>
