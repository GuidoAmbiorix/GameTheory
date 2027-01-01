<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { IconBook2, IconMicrophone, IconPlayerPause, IconPlayerPlay, IconWind, IconWindOff, IconX } from '@tabler/icons-vue'
import { recordLesson } from '@/modules/games/records'
import NovelHelp from '../components/NovelHelp.vue'
import NovelScene from '../components/NovelScene.vue'
import NovelText from '../components/NovelText.vue'
import { gameOf } from '../courses'
import { cancelHearing, canHear, hear } from '../hear'
import { chaptersOf, grade, helpAlong, isName, learnedWords, levelOf, NO_SPACES_FROM, pending, pieces, romanOf, seenIn } from '../novel'
import { useNovel } from '../novels'
import { speak, stopSpeaking } from '../speak'
import { likeness, sound } from '../talk'
import { loadTalks } from '../talks'
import { useCourse } from '../useCourse'
import { useMotion } from '../useMotion'
import { startWorld, stopWorld } from '../worldSound'

// Se lee de corrido. Nada detiene la historia: la voz, el hechizo y el diccionario están ahí solo si los quieres.
const route = useRoute()
const motion = useMotion()
const { id, course, missing, state } = useCourse()
const { novel, all, failed, marks, read, letters, mark } = useNovel(() => id.value, () => course.value?.novel, () => state.value?.done, () => String(route.params.chapter))
const at = computed(() => all.value.findIndex((c) => c.id === route.params.chapter))
const chapter = computed(() => (novel.value ? chaptersOf(novel.value).find((c) => c.id === route.params.chapter) : undefined))
const tight = computed(() => (chapter.value?.novel ?? 0) >= NO_SPACES_FROM)
const book = computed(() => novel.value?.books.find((b) => b.n === chapter.value?.novel))
const next = computed(() => all.value[at.value + 1])
const sounds = computed(() => new Map(course.value?.letters.flatMap((d) => d.items.map((x) => [x.t, x.r] as [string, string])) ?? []))
// La ayuda se fija al abrir el capítulo: no debe cambiar bajo tus ojos al terminarlo.
const before = ref<typeof read.value>([])
const help = computed(() => (novel.value && chapter.value ? helpAlong(novel.value, before.value, chapter.value, marks.value, letters.value) : []))
watch([() => route.params.chapter, () => !!state.value && !!chapter.value], () => { before.value = read.value }, { immediate: true })

const opened = ref(new Set<number>())
function tap(i: number, t: string, who: string) {
  if (playing.value >= 0) silence()
  const s = new Set(opened.value)
  if (!s.delete(i)) {
    s.add(i)
    speak(t, course.value!.voice, undefined, who)
  }
  opened.value = s
}
// Oír el capítulo de corrido, como un audiolibro: sigue solo hasta que lo pares.
const playing = ref(-1)
let turn = 0
function silence() {
  turn++
  playing.value = -1
  stopSpeaking()
}
async function listen() {
  if (playing.value >= 0) return silence()
  const mine = ++turn
  const lines = [...document.querySelectorAll<HTMLElement>('[data-line]')].map((el) => ({ el, i: Number(el.dataset.line) }))
  const from = Math.max(0, lines.findIndex((l) => l.el.getBoundingClientRect().bottom > 80))
  for (const { el, i } of lines.slice(from)) {
    const b = chapter.value?.blocks[i]
    if (mine !== turn || !b || !('es' in b)) break
    // Leer en voz alta una pregunta de lengua o lectura daría la respuesta.
    if (b.kind === 'ask' && b.part !== 'escucha' && !answers.value.has(i)) continue
    playing.value = i
    el.scrollIntoView?.({ block: 'center', behavior: motion.value ? 'smooth' : 'auto' })
    await speak(b.t, course.value!.voice, undefined, b.kind === 'ask' ? 'Narra' : b.who)
    if (mine === turn) await new Promise((r) => setTimeout(r, 350))
  }
  if (mine === turn) playing.value = -1
}

// Prueba de nivel: se contesta tocando y no detiene la lectura.
const answers = ref(new Map<number, number>())
const answer = (i: number, k: number) => { if (!answers.value.has(i)) answers.value = new Map(answers.value).set(i, k) }
const level = computed(() => levelOf(chapter.value?.novel ?? 0))
const result = computed(() => (chapter.value?.blocks.some((b) => b.kind === 'ask') ? grade(chapter.value.blocks, answers.value, level.value) : undefined))
/** Lo que se oyó se puede leer cuando ya contestaste lo que viene detrás. */
const shown = (i: number) => {
  const bs = chapter.value!.blocks
  let k = i
  while (bs[k]?.kind === 'heard') k++
  if (bs[k]?.kind !== 'ask') return true
  for (; bs[k]?.kind === 'ask'; k++) if (!answers.value.has(k)) return false
  return true
}

const parts = (t: string) => [...new Set(pieces(t).map((p) => p.word))].map((w) => novel.value!.words.get(w)).filter((w) => !!w)
/** Con una sola palabra nueva basta su significado; con más, la frase entera. */
const aid = (i: number, t: string, es: string) => {
  const left = pending(novel.value!, t, help.value[i].words)
  if (!left.length || opened.value.has(i)) return opened.value.has(i) ? es : ''
  return left.length === 1 && parts(t).length > 2 ? `${left[0].t}: ${left[0].es}` : es
}
const gloss = (i: number, t: string) => pending(novel.value!, t, help.value[i].words).map((w) => w.es.split(/[,;(]/)[0].trim()).join(' ')

const cast = ref<'' | 'oyendo' | 'bien' | 'casi'>('')
async function say(t: string) {
  stopSpeaking()
  cast.value = 'oyendo'
  const [heard, talk] = await Promise.all([hear(course.value!.voice, () => undefined), loadTalks(id.value, 1).catch(() => undefined)])
  const yomi = talk?.teacher.yomi ?? {}
  const want = sound(t, yomi)
  if (cast.value === 'oyendo') cast.value = heard.texts.some((x) => likeness(sound(x, yomi), want) >= 0.6) ? 'bien' : 'casi'
}

const closed = ref(false)
const mine = ref<string[]>([])
async function finish() {
  const old = learnedWords(seenIn(novel.value!, before.value), marks.value)
  const now = learnedWords(seenIn(novel.value!, [...before.value.filter((c) => c.id !== chapter.value!.id), chapter.value!]), marks.value)
  mine.value = [...now].filter((w) => !old.has(w) && !isName(novel.value!.words.get(w)))
  closed.value = true
  forget()
  await recordLesson(gameOf(id.value), chapter.value!.id)
}

const sheet = ref(false)
const dialog = ref<HTMLDialogElement>()
watch(sheet, async (s) => {
  await nextTick()
  if (s) dialog.value?.showModal?.()
  else dialog.value?.close?.()
})
const wind = ref(false)
watch(wind, (on) => (on ? startWorld() : stopWorld()))

// Vuelves a la línea donde lo dejaste.
const placeKey = () => `gt-novela:${String(route.params.chapter)}`
const store = (f: (s: Storage) => void) => { try { f(localStorage) } catch { /* sin almacenamiento */ } }
const forget = () => store((s) => s.removeItem(placeKey()))
let timer: ReturnType<typeof setTimeout> | undefined
// Al leer hacia abajo la barra se aparta; vuelve al subir un poco o al llegar al final.
const hidden = ref(false)
let lastY = 0
function keep() {
  const y = window.scrollY
  if (Math.abs(y - lastY) > 12) {
    hidden.value = y > lastY && y > 200 && y + window.innerHeight < document.documentElement.scrollHeight - 120
    lastY = y
  }
  clearTimeout(timer)
  timer = setTimeout(() => { if (chapter.value && !closed.value) store((s) => s.setItem(placeKey(), String(Math.round(window.scrollY)))) }, 400)
}
watch(() => help.value.length > 0 && chapter.value?.id, async (ready) => {
  if (!ready) return
  await nextTick()
  store((s) => { const y = Number(s.getItem(placeKey())); if (y > 300) window.scrollTo?.({ top: y }) })
}, { immediate: true })
watch(() => route.params.chapter, () => {
  silence()
  answers.value = new Map()
  cancelHearing()
  clearTimeout(timer)
  opened.value = new Set()
  closed.value = false
  cast.value = ''
})
onMounted(() => window.addEventListener('scroll', keep, { passive: true }))
onBeforeUnmount(() => {
  window.removeEventListener('scroll', keep)
  clearTimeout(timer)
  silence()
  cancelHearing()
  stopWorld()
})
</script>

<template>
  <article v-if="course && novel && chapter && book && state" class="min-h-screen bg-[#0b0a0e] pb-24 text-[#ece5d8]">
    <NovelScene :scene="book.scene" class="h-[46vh] min-h-[290px]" />
    <div class="mx-auto -mt-6 flex w-full max-w-[640px] flex-col px-5">
      <header class="relative flex flex-col gap-2 pb-10">
        <p class="text-[#b9b0a3]">{{ book.title }}</p>
        <h1 class="text-[clamp(32px,9vw,48px)] leading-[1.08]">{{ chapter.title }}</h1>
      </header>

      <div class="flex flex-col gap-5 font-book text-[19px] leading-[1.75]">
        <template v-for="(b, i) in chapter.blocks" :key="`${chapter.id}-${i}`">
          <p v-if="b.kind === 'text'">
            <template v-for="(p, j) in b.parts" :key="j">
              <template v-if="p.jp"><button type="button" class="text-[1.15em]" :aria-label="`Oír ${p.t}`" @click="speak(p.t, course.voice, undefined, 'Yuki')"><NovelText :text="p.t" :novel="novel" :sounds="sounds" :help="help[i]" :tight="tight" /></button><span v-if="gloss(i, p.t)" class="text-[#a9b7c9]"> ({{ gloss(i, p.t) }})</span></template>
              <template v-else>{{ p.t }}</template>
            </template>
          </p>
          <p v-else-if="b.kind === 'cut'" class="py-4 text-center text-[#8d8577]" aria-hidden="true">＊</p>
          <div v-else-if="b.kind === 'breath'" class="flex items-center gap-5 py-3 text-[#bcd3e6]">
            <span class="breath h-9 w-9 shrink-0 rounded-full bg-[#bcd3e6]/50" :class="{ '!animate-none': !motion }" aria-hidden="true" /><p>{{ b.t }}</p>
          </div>
          <button v-else-if="b.kind === 'heard'" type="button" :data-line="i" class="flex min-h-12 flex-col items-start text-left font-body" :class="{ now: playing === i }" @click="speak(b.t, course.voice, undefined, b.who)">
            <span class="flex items-center gap-2 text-[16px] text-[#ffd48a]"><IconPlayerPlay :size="18" />{{ b.who }}</span>
            <template v-if="shown(i)"><span class="text-[22px] leading-[1.9]"><NovelText :text="b.t" :novel="novel" :sounds="sounds" :help="help[i]" :tight="tight" /></span><span class="text-[17px] leading-snug text-[#c9c1b3]">{{ b.es }}</span></template>
          </button>
          <fieldset v-else-if="b.kind === 'ask'" class="my-3 flex flex-col gap-3 font-body" :data-line="i" :class="{ now: playing === i }">
            <legend class="text-[22px] leading-[1.9]"><NovelText :text="b.t" :novel="novel" :sounds="sounds" :help="help[i]" :tight="tight" :quiz="!answers.has(i)" /></legend>
            <p v-if="answers.has(i)" class="text-[17px] leading-snug text-[#c9c1b3]">{{ b.es }}</p>
            <button v-for="(o, k) in b.options" :key="k" type="button" lang="ja" class="min-h-12 rounded-lg border px-4 py-2 text-left text-[20px] leading-snug" :class="!answers.has(i) ? 'border-white/25' : k === b.right ? 'border-[#ffd48a] text-[#ffd48a]' : answers.get(i) === k ? 'border-white/25 line-through opacity-70' : 'border-white/10 opacity-60'" :aria-disabled="answers.has(i)" @click="answer(i, k)">{{ o.replace(/\s/g, tight ? '' : ' ') }}</button>
            <p class="sr-only" role="status">{{ !answers.has(i) ? '' : answers.get(i) === b.right ? 'Bien' : `La buena es ${b.options[b.right]}` }}</p>
          </fieldset>
          <button v-else-if="b.kind === 'line'" :data-line="i" type="button" class="flex flex-col items-start text-left" :class="[b.look === 'narra' ? '' : b.look === 'letrero' ? 'self-center rounded border-2 border-[#ffd48a]/60 bg-[#1a140d] px-6 py-3 font-body' : 'font-body', { now: playing === i }]" :aria-expanded="opened.has(i)" @click="tap(i, b.t, b.who)">
            <span v-if="!b.look" class="text-[14px] text-[#b9b0a3]">{{ b.who }}</span>
            <span class="leading-[1.9]" :class="b.look === 'narra' ? 'text-[22px]' : 'text-[25px] font-medium'"><NovelText :text="b.t" :novel="novel" :sounds="sounds" :help="help[i]" :tight="tight" /></span>
            <span v-if="aid(i, b.t, b.es)" class="text-[17px] leading-snug text-[#c9c1b3]">{{ aid(i, b.t, b.es) }}</span>
            <span v-if="opened.has(i)" class="mt-1 flex flex-col text-[15px] leading-relaxed text-[#a9b7c9]"><span v-for="w in parts(b.t)" :key="w!.t"><span lang="ja">{{ w!.t }}</span>, {{ romanOf(novel, w!.t, sounds) }}: {{ w!.es }}</span></span>
          </button>
          <div v-else class="my-5 flex flex-col items-center gap-3 text-center font-body">
            <button type="button" :data-line="i" class="flex flex-col items-center" :aria-expanded="opened.has(i)" @click="tap(i, b.t, b.who)">
              <span class="spell text-[clamp(30px,9vw,42px)] font-semibold leading-[1.8] text-[#ffe2ae]" :class="{ cast: cast === 'bien' }"><NovelText :text="b.t" :novel="novel" :sounds="sounds" :help="help[i]" :tight="tight" /></span>
              <span v-if="aid(i, b.t, b.es)" class="text-[17px] text-[#c9c1b3]">{{ aid(i, b.t, b.es) }}</span>
            </button>
            <button v-if="canHear()" type="button" class="flex min-h-11 items-center gap-2 rounded-full border border-[#ffd48a]/50 px-5 text-[16px] text-[#ffd48a]" :disabled="cast === 'oyendo'" @click="say(b.t)"><IconMicrophone :size="18" />{{ cast === 'oyendo' ? 'Te escucho…' : 'Decirlo con Nagi' }}</button>
            <p role="status" class="text-[16px] text-[#ffd48a]" :class="{ 'sr-only': !cast || cast === 'oyendo' }">{{ cast === 'bien' ? 'La palabra prendió.' : cast === 'casi' ? 'Casi prende. Tócala para oírla y prueba otra vez, o sigue leyendo.' : '' }}</p>
            <p class="text-left font-book text-[19px] leading-[1.75]">{{ b.then }}</p>
          </div>
        </template>
      </div>

      <footer class="flex flex-col items-center gap-5 py-14 text-center">
        <div v-if="result?.done" role="status" class="flex flex-col gap-1 text-lg">
          <p class="font-display text-2xl">{{ result.passed ? `Pasaste la prueba de ${level.name}` : `Todavía no es tu ${level.name}` }}</p>
          <p v-for="p in result.parts" :key="p.title">{{ p.title }}: {{ p.right }} de {{ p.total }}</p>
          <p class="text-[15px] text-[#b9b0a3]">Usa las notas de corte del examen oficial, que puntúa de otra forma: tómalo como orientación.</p>
        </div>
        <button v-if="!closed" type="button" class="min-h-12 rounded-full bg-[#ffd48a] px-7 text-lg font-semibold text-[#1b130a]" @click="finish">Cerrar el capítulo</button>
        <template v-else>
          <p v-if="mine.length" role="status">{{ mine.length === 1 ? 'Se encendió una linterna' : `Se encendieron ${mine.length} linternas` }}: <span v-for="(w, k) in mine" :key="w"><b lang="ja" class="text-xl text-[#ffd48a]">{{ w }}</b>{{ k < mine.length - 1 ? '、 ' : '.' }}</span><span class="mt-1 block text-[16px] text-[#b9b0a3]">{{ mine.length === 1 ? 'Ya es tuya: no llevará más' : 'Ya son tuyas: no llevarán más' }} traducción.</span></p>
          <RouterLink v-if="next" :to="`/idiomas/${id}/novela/${next.id}`" class="rounded-full bg-[#ffd48a] px-7 py-3 text-lg font-semibold text-[#1b130a]">Seguir: {{ next.title }}</RouterLink>
          <p v-else class="text-lg">Continuará.</p>
        </template>
        <p class="text-[14px] text-[#8d8577]">Voces: VOICEVOX:ずんだもん, 九州そら, 中国うさぎ, 四国めたん, 東北ずん子, 東北きりたん, 東北イタコ, 中部つるぎ, あんこもん, 玄野武宏</p>
      </footer>
    </div>

    <nav class="fixed inset-x-0 bottom-0 z-20 border-t border-white/10 bg-[#0b0a0e] pb-[env(safe-area-inset-bottom)] transition-transform duration-300 focus-within:translate-y-0" :class="{ 'translate-y-full': hidden }" aria-label="Ayuda de lectura">
      <div class="mx-auto flex max-w-[640px] justify-around px-3">
        <RouterLink :to="`/idiomas/${id}`" class="tool"><IconX :size="20" />Salir</RouterLink>
        <button type="button" class="tool" @click="sheet = true"><IconBook2 :size="20" />Diccionario</button>
        <button type="button" class="tool" :aria-pressed="playing >= 0" :class="{ '!text-[#ffd48a]': playing >= 0 }" @click="listen"><component :is="playing >= 0 ? IconPlayerPause : IconPlayerPlay" :size="20" />{{ playing >= 0 ? 'Parar' : 'Escuchar' }}</button>
        <button type="button" class="tool" :aria-pressed="wind" :class="{ '!text-[#ffd48a]': wind }" @click="wind = !wind"><component :is="wind ? IconWind : IconWindOff" :size="20" />Ambiente</button>
      </div>
    </nav>
    <dialog ref="dialog" class="sheet fixed inset-x-0 bottom-0 top-auto m-0 mx-auto h-[86vh] w-full max-w-[680px] flex-col overflow-y-auto overscroll-contain rounded-t-2xl border border-line bg-bg p-5 text-ink open:flex" aria-label="Diccionario y letras" @close="sheet = false" @click.self="sheet = false">
      <template v-if="sheet">
        <button type="button" class="mb-3 flex min-h-11 items-center gap-2 self-end px-2" @click="sheet = false"><IconX :size="20" />Cerrar</button>
        <NovelHelp :course="course" :novel="novel" :read="[...before.filter((c) => c.id !== chapter!.id), chapter]" :marks="marks" :letters="letters" @mark="mark" />
      </template>
    </dialog>
  </article>
  <div v-else-if="missing || failed || (course && at < 0)" class="flex flex-col items-start gap-4 p-6"><h1 class="text-3xl">Ese capítulo no existe</h1><RouterLink :to="`/idiomas/${id}`" class="btn-ghost">Volver al curso</RouterLink></div>
  <p v-else class="p-6 text-muted">Abriendo la novela…</p>
</template>

<style scoped>
.tool { @apply flex min-h-14 flex-col items-center justify-center gap-0.5 px-3 text-[13px] text-[#c9c1b3]; }
.sheet::backdrop { background: rgb(0 0 0 / 0.65); }
.spell { text-shadow: 0 0 26px rgb(255 190 90 / 0.45); }
.now { @apply outline outline-2 outline-offset-8 outline-[#ffd48a]/50; }
.cast { animation: cast 1.6s ease-out; }
.breath { animation: breath 8s ease-in-out infinite; }
@keyframes cast { 0% { transform: scale(1); } 25% { transform: scale(1.12); text-shadow: 0 0 70px rgb(255 190 90); } 100% { transform: scale(1); } }
@keyframes breath { 0%, 100% { transform: scale(0.6); opacity: 0.5; } 50% { transform: scale(1.25); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .cast { animation: none; } }
</style>
