<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { IconPlayerPause, IconPlayerPlay, IconVolume, IconVolumeOff } from '@tabler/icons-vue'
import { db } from '@/db/database'
import { RailSim, colorLevel, ideaLevel, layout, makeTree, starsFor, type Tree } from '../trains/engine'
import { PACKS, type IdeaStation } from '../trains/ideas'
import { Renderer, WORLDS } from '../trains/render'
import type { GymResult } from '../records'

const props = defineProps<{ level: number; track: number }>()
const emit = defineEmits<{ (e: 'finished', r: GymResult): void }>()

const ideas = props.track > 0
const mix = props.track > PACKS.length
const cfg = ideas ? ideaLevel(props.level, mix) : colorLevel(props.level)
const world = ideas ? (props.track - 1) % WORLDS.length : Math.floor((props.level - 1) / 4) % WORLDS.length

const phase = ref<'intro' | 'play' | 'end'>('intro')
const paused = ref(false)
const sound = ref(false)
const canvas = ref<HTMLCanvasElement | null>(null)
const wrapEl = ref<HTMLDivElement | null>(null)
// Solo cambian con eventos (sale o llega un tren): el bucle de animación no toca nada reactivo.
const hud = ref({ ok: 0, seen: 0, missed: 0 })
interface Card { id: number; text: string; target: number; state: 'viaja' | 'ok' | 'mal'; went?: number }
const cards = ref<Card[]>([])
const misses = ref<Card[]>([])
const links = ref<Record<string, { book: string; chapter: number; title: string }>>({})

let tree: Tree
let sim: RailSim
let view: Renderer
let raf = 0
let before = 0
let names: IdeaStation[] = []
let bags: string[][] = []
let audio: AudioContext | null = null
let watchSize: ResizeObserver | null = null

const traveling = computed(() => cards.value.filter((c) => c.state === 'viaja'))
const lastDone = computed(() => [...cards.value].reverse().find((c) => c.state !== 'viaja'))

async function start() {
  phase.value = 'play'
  paused.value = false
  cards.value = []
  misses.value = []
  hud.value = { ok: 0, seen: 0, missed: 0 }
  await nextTick()
  if (!canvas.value || !wrapEl.value) return
  const w = wrapEl.value.clientWidth
  tree = makeTree(cfg.stations, { vertical: w < 560, labels: ideas })
  const all = mix ? PACKS.flatMap((p) => p.stations) : ideas ? PACKS[props.track - 1].stations.slice(0, cfg.stations) : []
  names = shuffle(all).slice(0, cfg.stations)
  bags = names.map((s) => shuffle(s.cases))
  sim = new RailSim(tree, layout(tree, w), cfg)
  fit()
  view = new Renderer(canvas.value, { tree, sim, world, guide: cfg.guide, names: ideas ? names.map((n) => n.label) : undefined })
  watchSize?.disconnect()
  watchSize = new ResizeObserver(() => {
    if (phase.value !== 'play' || !wrapEl.value || wrapEl.value.clientWidth === sim.geo.w) return
    sim.resize(layout(tree, wrapEl.value.clientWidth))
    fit()
    view.resize()
    view.frame(0)
  })
  watchSize.observe(wrapEl.value)
  // La red puede quedar bajo la pantalla: se trae a la vista.
  if (wrapEl.value.getBoundingClientRect().bottom > innerHeight) wrapEl.value.scrollIntoView({ block: 'center' })
  before = 0
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(loop)
}
function fit() {
  canvas.value!.style.width = sim.geo.w + 'px'
  canvas.value!.style.height = sim.geo.h + 'px'
}
const shuffle = <T,>(xs: T[]) => xs.map((x) => ({ x, k: Math.random() })).sort((a, b) => a.k - b.k).map((o) => o.x)

function loop(t: number) {
  if (paused.value || phase.value !== 'play') return
  const dt = before ? Math.min(0.05, (t - before) / 1000) : 0
  before = t
  sim.update(dt, (tr) => {
    if (!ideas) return
    const bag = bags[tr.target]
    if (!bag.length) bag.push(...shuffle(names[tr.target].cases))
    cards.value.push({ id: tr.id, text: bag.pop()!, target: tr.target, state: 'viaja' })
  }, ({ train, station, ok }) => {
    view.arrived(station, ok, train.value)
    beep(ok ? (train.value > 1 ? 880 : 660) : 170, ok ? 0.12 : 0.2)
    hud.value = { ok: sim.correct, seen: sim.arrived, missed: sim.missed }
    const card = cards.value.find((c) => c.id === train.id)
    if (card) {
      card.state = ok ? 'ok' : 'mal'
      card.went = station
      if (!ok) misses.value.push(card)
    }
  })
  view.frame(dt)
  if (sim.done) window.setTimeout(end, 700)
  else raf = requestAnimationFrame(loop)
}
const pct = computed(() => (hud.value.seen ? Math.round((hud.value.ok / hud.value.seen) * 100) : 0))

async function end() {
  if (phase.value !== 'play') return
  phase.value = 'end'
  emit('finished', { stars: starsFor(sim.missed), score: pct.value, data: { ok: sim.correct, total: sim.arrived, toggles: sim.toggles } })
  // Dónde repasar cada idea fallada: primer capítulo que la trata.
  const out: typeof links.value = {}
  for (const s of new Set(misses.value.map((m) => names[m.target].slug))) {
    const link = await db.conceptLinks.where('conceptSlug').equals(s).first()
    const book = link && (await db.books.get(link.bookSlug))
    if (link && book) out[s] = { book: link.bookSlug, chapter: link.chapter, title: book.title }
  }
  links.value = out
}

function toggle(id: number) {
  sim.toggle(id)
  view.tapped(id)
  beep(420, 0.04)
}
function tap(e: PointerEvent) {
  if (paused.value) return
  const r = canvas.value!.getBoundingClientRect()
  const x = e.clientX - r.left
  const y = e.clientY - r.top
  let best = -1
  let dist = Math.max(30, sim.geo.size * 0.55)
  for (const id of tree.switches) {
    const p = sim.geo.pos[id]
    const d = Math.hypot(p.x - x, p.y - y)
    if (d < dist) { dist = d; best = id }
  }
  if (best >= 0) toggle(best)
}
function pause(on = !paused.value) {
  if (phase.value !== 'play' || paused.value === on) return
  paused.value = on
  before = 0
  cancelAnimationFrame(raf)
  if (!on) raf = requestAnimationFrame(loop)
}
function onKey(e: KeyboardEvent) {
  if (phase.value !== 'play' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
  const tag = (e.target as HTMLElement | null)?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA') return
  if (e.code === 'KeyP') return pause()
  const id = /^[1-9]$/.test(e.key) && !paused.value ? tree.switches.find((s) => tree.nodes[s].label === Number(e.key)) : undefined
  if (id !== undefined) toggle(id)
}
const onHide = () => document.hidden && pause(true)

function beep(freq: number, dur: number) {
  if (!sound.value) return
  audio ??= new AudioContext()
  const o = audio.createOscillator()
  const g = audio.createGain()
  o.type = 'triangle'
  o.frequency.value = freq
  g.gain.setValueAtTime(0.12, audio.currentTime)
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur)
  o.connect(g).connect(audio.destination)
  o.start()
  o.stop(audio.currentTime + dur)
}
onMounted(() => { window.addEventListener('keydown', onKey); document.addEventListener('visibilitychange', onHide) })
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  watchSize?.disconnect()
  audio?.close()
  phase.value = 'intro'
  window.removeEventListener('keydown', onKey)
  document.removeEventListener('visibilitychange', onHide)
})
const advice = computed(() => {
  if (!hud.value.missed) return 'Ni un fallo. El siguiente nivel añade una estación.'
  if (starsFor(hud.value.missed)) return 'Nivel superado. Para las tres estrellas, prepara el cambio del tren siguiente mientras el actual ya va por su vía.'
  return ideas ? 'Lee primero qué hace la persona y para qué; después busca la estación. Repasa abajo las que fallaste.' : 'No sigas a todos los trenes: atiende solo al que está más cerca de su próximo cambio.'
})
</script>

<template>
  <div class="card flex flex-col gap-4 !p-3 sm:!p-5">
    <template v-if="phase === 'intro'">
      <span class="eyebrow">// {{ WORLDS[world].name }}</span>
      <p v-if="ideas">Cada tren trae un caso, que lees antes de que salga del túnel. Toca los <b class="text-teal">discos</b> para girar las vías y llévalo a la estación del concepto que lo explica.</p>
      <p v-else>Los trenes salen del túnel y no se detienen. Toca los <b class="text-teal">discos</b> para girar las vías y lleva cada tren a la estación de su color y letra.</p>
      <p class="font-mono text-[12px] text-muted">Teclado: números 1–9 para los discos (de arriba abajo), P para pausar.</p>
      <button class="btn-primary self-start" @click="start">Empezar nivel {{ level }}</button>
    </template>

    <template v-else-if="phase === 'play'">
      <div class="flex items-center gap-4 font-mono text-[13px] text-muted">
        <span>Trenes <b class="text-ink">{{ hud.seen }} / {{ cfg.total }}</b></span>
        <span>Bien <b class="text-teal">{{ hud.ok }}</b></span>
        <span :aria-label="`${hud.missed} fallos de 3 permitidos`">Fallos <b :class="hud.missed > 3 ? 'text-red' : hud.missed ? 'text-gold' : 'text-ink'">{{ hud.missed }} / 3</b></span>
        <button class="ml-auto p-1.5 hover:text-teal" :aria-label="sound ? 'Silenciar' : 'Activar sonido'" @click="sound = !sound"><component :is="sound ? IconVolume : IconVolumeOff" :size="20" /></button>
        <button class="p-1.5 hover:text-teal" :aria-label="paused ? 'Continuar' : 'Pausar'" @click="pause()"><component :is="paused ? IconPlayerPlay : IconPlayerPause" :size="20" /></button>
      </div>
      <div ref="wrapEl" class="relative w-full overflow-hidden rounded-xl">
        <canvas ref="canvas" class="block cursor-pointer touch-manipulation select-none" aria-label="Red de vías. Usa las teclas numéricas para girar los discos." role="application" @pointerdown.prevent="tap"></canvas>
        <button v-if="paused" class="absolute inset-0 grid place-items-center bg-bg/80 text-xl font-bold text-teal" @click="pause(false)">En pausa · toca para seguir</button>
      </div>
      <div v-if="ideas" class="flex min-h-[150px] flex-col gap-2" aria-live="polite">
        <TransitionGroup name="card">
          <p v-for="c in traveling" :key="c.id" class="flex items-start gap-3 rounded-xl border border-line bg-bg px-3 py-2 text-[15.5px]"><b class="grid h-6 w-6 flex-none place-items-center rounded-full bg-ink font-mono text-[13px] text-bg">{{ c.id }}</b>{{ c.text }}</p>
        </TransitionGroup>
        <p v-if="lastDone" class="rounded-xl px-3 py-2 text-[14.5px]" :class="lastDone.state === 'ok' ? 'bg-teal-soft' : 'bg-red-soft'">
          <b :class="lastDone.state === 'ok' ? 'text-teal' : 'text-red'">{{ lastDone.id }} · {{ names[lastDone.target].label }}.</b> {{ names[lastDone.target].clue }}
        </p>
      </div>
    </template>

    <template v-else>
      <h2 class="text-2xl font-bold">{{ hud.ok }} de {{ hud.seen }} trenes</h2>
      <p>{{ advice }}</p>
      <div v-if="misses.length" class="flex flex-col gap-2">
        <h3 class="text-lg font-bold">Para repasar</h3>
        <article v-for="m in misses" :key="m.id" class="rounded-xl border border-line bg-bg p-3">
          <p class="text-[15.5px]">{{ m.text }}</p>
          <p class="mt-1 text-[14.5px] text-muted">Era <RouterLink :to="`/concepto/${names[m.target].slug}`" class="font-bold text-teal hover:underline">{{ names[m.target].label }}</RouterLink>, no «{{ names[m.went!].label }}». {{ names[m.target].clue }}</p>
          <RouterLink v-if="links[names[m.target].slug]" :to="`/libro/${links[names[m.target].slug].book}/${links[names[m.target].slug].chapter}`" class="font-mono text-[12px] text-teal hover:underline">leerlo en {{ links[names[m.target].slug].title }} →</RouterLink>
        </article>
      </div>
    </template>
  </div>
</template>

<style scoped>
.card-enter-active { transition: opacity .25s, transform .25s; }
.card-enter-from { opacity: 0; transform: translateX(-14px); }
.card-leave-active { display: none; }
@media (prefers-reduced-motion: reduce) { .card-enter-active { transition: none; } }
</style>
