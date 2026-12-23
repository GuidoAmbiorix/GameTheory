<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Beat } from '@/content/schema'
import { getChapter } from '@/db/queries'
import { useLive } from '@/modules/shared/composables/useLive'
import { choose, nameFor, readingMs, remaining, rushMs } from './scene'
import { useHeartbeat } from './useHeartbeat'
import { usePartner } from './usePartner'

const route = useRoute()
const router = useRouter()
const slug = computed(() => String(route.params.slug))
const number = computed(() => Number(route.params.chapter))
const chapter = useLive(() => getChapter(slug.value, number.value), undefined, () => [slug.value, number.value])
const back = computed(() => `/libro/${slug.value}/${number.value}`)

const { partner, setPartner } = usePartner()
// En la parte práctica la escena siempre es con ella.
const who = computed(() => (chapter.value?.applied ? partner.value : 'ella'))
const say = (t: string) => nameFor(t, who.value)

const LAST = 7
const phase = ref<'door' | 'on' | 'end'>('door')
const lines = ref<{ id: number; text: string }[]>([])
const rest = ref<Beat[]>([])
const now = ref<Exclude<Beat, string> | null>(null)
// Tramo final: una palabra cada vez, más deprisa, y después nada.
const word = ref('')
const black = ref(false)
const BLACK_MS = 1000
const holding = ref(false)
const pulse = ref(false)
let id = 0
let size = 1
let timer: ReturnType<typeof setTimeout> | undefined

const tension = computed(() => (phase.value === 'door' ? 0 : Math.min(1, 1 - remaining(rest.value) / size)))
const rushing = computed(() => !!now.value && 'rush' in now.value)
/** Lo primero que podrías decirle ahora mismo. */
const message = computed(() => chapter.value?.applied?.say[0]?.text)
const heart = useHeartbeat(() => tension.value)

function put(text: string) {
  lines.value = [...lines.value, { id: ++id, text }].slice(-LAST)
}
function begin() {
  clearTimeout(timer)
  word.value = ''
  black.value = false
  rest.value = [...(chapter.value?.immersion ?? [])]
  size = Math.max(1, remaining(rest.value))
  lines.value = []
  now.value = null
  phase.value = 'on'
  if (pulse.value) heart.start()
  step()
}
function step() {
  // En el tramo final el reloj es de la escena: un toque no lo cancela.
  if (phase.value !== 'on' || now.value) return
  clearTimeout(timer)
  const [b, ...more] = rest.value
  rest.value = more
  if (b === undefined) {
    phase.value = 'end'
    heart.stop()
  } else if (typeof b === 'string') {
    put(say(b))
    // Si toca decidir, los botones salen con la frase: sin esperas ni un toque de más.
    const next = more[0]
    if (typeof next === 'object' && 'options' in next) {
      now.value = next
      rest.value = more.slice(1)
    } else if (holding.value) timer = setTimeout(step, readingMs(b))
  } else {
    now.value = b
    if ('rush' in b) rush(b.rush, 0)
  }
}
function rush(words: string[], i: number) {
  lines.value = []
  if (i < words.length) {
    word.value = say(words[i])
    timer = setTimeout(() => rush(words, i + 1), rushMs(i, words.length))
    return
  }
  word.value = ''
  black.value = true
  timer = setTimeout(() => {
    black.value = false
    now.value = null
    step()
  }, BLACK_MS)
}
function pick(o: { label: string; beats: Beat[] }) {
  rest.value = choose(rest.value, o)
  now.value = null
  step()
}

const interactive = (t: EventTarget | null) => t instanceof HTMLElement && !!t.closest('button, a')
function press(e: PointerEvent) {
  if (phase.value !== 'on' || interactive(e.target)) return
  holding.value = true
  step()
}
function release() {
  holding.value = false
  if (!rushing.value) clearTimeout(timer)
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') return void router.push(back.value)
  if (now.value && 'options' in now.value && !e.repeat) {
    const o = now.value.options[Number(e.key) - 1]
    if (o) return pick(o)
  }
  if (phase.value !== 'on' || interactive(e.target) || ![' ', 'Enter', 'ArrowRight', 'ArrowDown'].includes(e.key)) return
  e.preventDefault()
  if (e.repeat) return
  holding.value = true
  step()
}
function togglePulse() {
  pulse.value = !pulse.value
  if (phase.value !== 'on') return
  if (pulse.value) heart.start()
  else heart.stop()
}

onMounted(() => {
  window.addEventListener('keydown', onKey)
  window.addEventListener('keyup', release)
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', release)
  window.addEventListener('blur', release)
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('keyup', release)
  window.removeEventListener('pointerup', release)
  window.removeEventListener('pointercancel', release)
  window.removeEventListener('blur', release)
})
</script>

<template>
  <main class="dark-room" :class="{ holding, rushing, black }" :style="{ '--t': tension, '--beat': `${60 / (14 + 34 * tension)}s` }" @pointerdown="press" @contextmenu.prevent>
    <div class="ember" aria-hidden="true"></div>
    <header>
      <button type="button" :aria-pressed="pulse" @click="togglePulse">{{ pulse ? 'Quitar latido' : 'Poner latido' }}</button>
      <RouterLink :to="back">Encender la luz</RouterLink>
    </header>

    <div v-if="!chapter" class="center">Bajando la luz…</div>

    <div v-else-if="!chapter.immersion" class="center">
      <p>Este capítulo no tiene escena.</p>
      <RouterLink :to="back" class="go">Volver al libro</RouterLink>
    </div>

    <div v-else-if="phase === 'door'" class="center">
      <h1>{{ chapter.title }}</h1>
      <fieldset v-if="chapter.applied">
        <legend>¿Con quién lo imaginas?</legend>
        <button v-for="p in (['él', 'ella'] as const)" :key="p" type="button" class="opt" :aria-pressed="partner === p" @click="setPartner(p)">Con {{ p }}</button>
      </fieldset>
      <button type="button" class="go" @click="begin">Apagar la luz</button>
      <p class="hint">Cada toque, una frase: ve tan deprisa como quieras. Si dejas el dedo puesto, avanza sola.</p>
    </div>

    <template v-else>
      <div class="lines" aria-live="polite">
        <TransitionGroup name="line">
          <p v-for="(l, i) in lines" :key="l.id" :style="{ opacity: i === lines.length - 1 ? 1 : Math.max(0.12, 0.62 - (lines.length - 2 - i) * 0.13) }">{{ l.text }}</p>
        </TransitionGroup>
      </div>

      <p v-if="word" :key="word + lines.length" class="word" aria-live="off">{{ word }}</p>

      <div class="below">
        <div v-if="now && 'options' in now" class="options">
          <button v-for="o in now.options" :key="o.label" type="button" class="opt" @click="pick(o)">{{ say(o.label) }}</button>
        </div>
        <div v-else-if="phase === 'end'" class="options">
          <p class="go-now">Deja el teléfono y ve a buscar a tu pareja.<template v-if="message"> Dile: «{{ message }}»</template></p>
          <RouterLink :to="back" class="opt">Encender la luz y leer la lección</RouterLink>
          <button type="button" class="opt" @click="begin">Otra vez, decidiendo distinto</button>
        </div>
        <p v-else-if="lines.length < 3 && !holding && !rushing && !black" class="hint">Mantén pulsado</p>
      </div>
    </template>
  </main>
</template>

<style scoped>
.dark-room {
  position: fixed; inset: 0; overflow: hidden; background: #050303; color: #ecdcc4;
  display: flex; flex-direction: column; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
  font-family: Literata, Georgia, serif;
}
/* Una brasa detrás del texto: respira, crece y se acelera con la escena. */
.ember {
  position: absolute; left: 50%; top: 58%; width: 130vmax; height: 130vmax; translate: -50% -50%; pointer-events: none;
  background: radial-gradient(circle, rgb(150 38 28 / 0.55), rgb(80 18 14 / 0.22) 32%, transparent 58%);
  opacity: calc(0.22 + 0.6 * var(--t)); transition: opacity 1.5s;
  animation: ember var(--beat) ease-in-out infinite;
}
.holding .ember { filter: brightness(1.35); }
@keyframes ember { 50% { scale: 1.12; } }
header, .center, .lines, .below { position: relative; z-index: 1; }
header { display: flex; justify-content: space-between; padding: max(14px, env(safe-area-inset-top)) 18px 0; font: 500 13px 'Instrument Sans', sans-serif; }
header > * { color: #a08a72; padding: 8px 4px; }
header > *:hover { color: #ecdcc4; }
.center { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 28px; padding: 0 24px 6vh; text-align: center; }
h1 { font-family: 'Bodoni Moda', Literata, serif; font-weight: 600; font-variation-settings: 'opsz' 6; font-size: clamp(36px, 7vw, 64px); line-height: 1.1; }
fieldset { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
legend { width: 100%; margin-bottom: 12px; color: #b8a288; }
.lines {
  flex: 1; min-height: 0; width: 100%; max-width: 680px; margin: 0 auto; padding: 0 24px; overflow: hidden;
  display: flex; flex-direction: column; justify-content: flex-end; gap: 0.85em;
  font-size: clamp(20px, 2.5vw, 27px); line-height: 1.5;
  mask-image: linear-gradient(transparent, #000 32%); -webkit-mask-image: linear-gradient(transparent, #000 32%);
}
.lines p { transition: opacity 1.1s; text-wrap: pretty; }
.line-enter-from { opacity: 0 !important; filter: blur(7px); translate: 0 10px; }
.line-enter-active { transition: opacity 0.45s, filter 0.45s, translate 0.45s !important; }
.line-leave-active { display: none; }
.word { position: absolute; inset: 0; display: grid; place-items: center; z-index: 2; padding: 0 20px 8vh; text-align: center; font-style: italic; font-size: clamp(44px, 11vw, 120px); line-height: 1.05; color: #f6d3bd; pointer-events: none; }
.rushing .ember { opacity: 1; transition-duration: 5s; animation-duration: 0.75s; }
.black .ember { opacity: 0; transition-duration: 0.1s; }
.black header { opacity: 0; }
.go-now { text-align: center; font-size: 18px; line-height: 1.5; margin-bottom: 6px; }
.below { height: 270px; flex: none; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; padding: 34px 24px 24px; }
.options { width: 100%; max-width: 480px; display: flex; flex-direction: column; gap: 12px; }
.opt, .go { font: 600 16px/1.35 'Instrument Sans', sans-serif; border: 1px solid rgb(190 92 70 / 0.6); border-radius: 10px; padding: 13px 20px; color: #ecdcc4; background: rgb(60 18 14 / 0.45); text-align: center; }
.opt:hover, .opt[aria-pressed='true'] { background: rgb(142 43 38 / 0.75); border-color: #d98a6c; }
.go { background: rgb(142 43 38 / 0.9); padding: 15px 34px; }
.go:hover { background: rgb(172 56 46); }
.hint { max-width: 380px; color: #a08a72; font: 14px/1.55 'Instrument Sans', sans-serif; }
@media (max-height: 640px) { .below { height: 220px; padding-top: 18px; } }
@media (prefers-reduced-motion: reduce) { .ember { animation: none; } .line-enter-active { transition: none !important; } }
</style>
