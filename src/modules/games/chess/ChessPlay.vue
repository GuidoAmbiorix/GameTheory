<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import { Chess } from 'chess.js'
import GameCoach from '@/modules/school/GameCoach.vue'
import { look as advise } from './school/coach'
import ChessBoard from './ChessBoard.vue'
import { spanish, split, type CMove, type CState } from './adapter'
import { Engine, showScore, type Line } from './engine'
import { chessLevel } from './levels'

const props = defineProps<{ difficulty: number }>()
const emit = defineEmits<{ (e: 'finished', result: 'win' | 'loss' | 'draw'): void }>()

const cfg = chessLevel(props.difficulty)
const game = new Chess()
let engine: Engine | null = null
const color = ref<'w' | 'b'>('w')
const state = shallowRef<CState | null>(null)
const sans = ref<string[]>([])
const thinking = ref(false)
const over = ref('')
const error = ref('')
const lines = ref<{ score: string; text: string; first: string }[]>([])
const analysing = ref(false)
const slips = ref<{ n: string; played: string; best: string; fen: string; move: string; arrow: string; loss: string }[] | null>(null)
const progress = ref(0)
const shown = ref<CState | null>(null)
const arrow = ref('')
const coach = ref(props.difficulty <= 3)
const coaching = computed(() => (coach.value && state.value && !over.value && !thinking.value ? advise(state.value.fen) : null))
onBeforeUnmount(() => engine?.close())

function sync(last?: CMove) {
  state.value = { fen: game.fen(), hero: color.value, last: last ? [last.slice(0, 2), last.slice(2, 4)] : undefined }
  sans.value = game.history().map(spanish)
  lines.value = []
  arrow.value = ''
}
function start() {
  engine ??= new Engine()
  game.reset()
  over.value = error.value = ''
  slips.value = shown.value = null
  sync()
  if (color.value === 'b') machine()
}
function finish(result: 'win' | 'loss' | 'draw', text: string) {
  over.value = text
  emit('finished', result)
}
function ended() {
  if (!game.isGameOver()) return false
  if (game.isCheckmate()) game.turn() === color.value ? finish('loss', 'Jaque mate. Ganó la máquina.') : finish('win', '¡Jaque mate! Ganaste.')
  else finish('draw', game.isStalemate() ? 'Tablas por rey ahogado.' : game.isThreefoldRepetition() ? 'Tablas por repetición.' : 'Tablas.')
  return true
}
async function machine() {
  thinking.value = true
  error.value = ''
  try {
    const wait = new Promise((r) => setTimeout(r, 450))
    const all = game.moves({ verbose: true })
    const best = Math.random() < cfg.slip ? all[Math.floor(Math.random() * all.length)].lan : (await engine!.search(game.fen(), cfg)).best
    await wait
    if (over.value || !state.value) return
    game.move(split(best))
    sync(best)
    ended()
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    thinking.value = false
  }
}
function play(m: CMove) {
  if (thinking.value || over.value) return
  game.move(split(m))
  sync(m)
  if (!ended()) machine()
}
function retry() {
  engine?.close()
  engine = new Engine()
  machine()
}
/** Variante en notación española, con hasta seis jugadas. */
function words(fen: string, l: Line) {
  const c = new Chess(fen)
  return l.moves.slice(0, 6).map((m) => spanish(c.move(split(m)).san)).join(' ')
}
async function think() {
  const fen = game.fen()
  analysing.value = true
  try {
    const r = await engine!.search(fen, { depth: 13, lines: 3 })
    if (fen !== game.fen()) return
    lines.value = r.lines.map((l) => ({ score: showScore(l.score, game.turn()), text: words(fen, l), first: l.moves[0] }))
    arrow.value = r.best
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    analysing.value = false
  }
}
/** Busca tus tres jugadas que más ventaja perdieron. */
async function review() {
  analysing.value = true
  const clamp = (s: number) => Math.max(-1000, Math.min(1000, s))
  const mine = game.history({ verbose: true }).filter((m) => m.color === color.value)
  const found: { loss: number; item: NonNullable<typeof slips.value>[number] }[] = []
  try {
    for (const [k, m] of mine.entries()) {
      progress.value = Math.round((k / mine.length) * 100)
      const a = await engine!.search(m.before, { depth: 11 })
      if (a.best === m.lan) continue
      const c = new Chess(m.after)
      const after = c.isCheckmate() ? 1000 : c.isGameOver() ? 0 : -clamp((await engine!.search(m.after, { depth: 10 })).lines[0]?.score ?? 0)
      const loss = clamp(a.lines[0]?.score ?? 0) - after
      if (loss >= 80) found.push({ loss, item: { n: `${new Chess(m.before).moveNumber()}${m.color === 'w' ? '.' : '…'}`, played: spanish(m.san), best: words(m.before, a.lines[0]), fen: m.before, move: m.lan, arrow: a.best, loss: (loss / 100).toFixed(1).replace('.', ',') } })
    }
    slips.value = found.sort((x, y) => y.loss - x.loss).slice(0, 3).map((x) => x.item)
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    analysing.value = false
  }
}
function look(s: NonNullable<typeof slips.value>[number]) {
  shown.value = { fen: s.fen, hero: color.value }
  arrow.value = s.arrow
}
const pairs = computed(() => Array.from({ length: Math.ceil(sans.value.length / 2) }, (_, k) => `${k + 1}. ${sans.value[k * 2]} ${sans.value[k * 2 + 1] ?? ''}`))
</script>

<template>
  <div v-if="!state" class="card flex flex-col gap-3 !p-5">
    <p>Antes de mover, mira las respuestas del rival: jaques, capturas y amenazas. Es minimax hecho a mano.</p>
    <div class="flex gap-2" role="group" aria-label="Color">
      <button class="btn-ghost" :class="color === 'w' ? '!border-teal !text-teal' : ''" :aria-pressed="color === 'w'" @click="color = 'w'">Blancas</button>
      <button class="btn-ghost" :class="color === 'b' ? '!border-teal !text-teal' : ''" :aria-pressed="color === 'b'" @click="color = 'b'">Negras</button>
    </div>
    <GameCoach v-model="coach" game="chess" setup />
    <button class="btn-primary self-start" @click="start">Empezar</button>
  </div>
  <div v-else class="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
    <div class="card flex justify-center !p-2 sm:!p-4"><ChessBoard :state="shown ?? state" :arrow="arrow" :interactive="!thinking && !over" @move="play" /></div>
    <aside class="flex flex-col gap-3">
      <p v-if="error" class="rounded-xl bg-red-soft p-3 text-[15px]" role="alert">{{ error }} <button v-if="!over" class="font-bold underline" @click="retry">Reintentar</button></p>
      <div v-if="over" class="panel-hl flex flex-col gap-3 p-4" role="status">
        <b class="text-lg">{{ over }}</b>
        <div class="flex flex-wrap gap-2">
          <button class="btn-primary" @click="start">Otra partida</button>
          <button v-if="!slips" class="btn-ghost" :disabled="analysing" @click="review">{{ analysing ? `Revisando ${progress} %` : 'Revisar mis jugadas' }}</button>
        </div>
        <p v-if="slips && !slips.length" class="text-[15px]">Ninguna jugada tuya perdió ventaja clara.</p>
        <button v-for="s in slips" :key="s.n" class="rounded-xl border border-line bg-bg p-3 text-left text-[15px] hover:border-teal" @click="look(s)"><b>{{ s.n }} {{ s.played }}</b> perdió {{ s.loss }} peones de ventaja.<span class="block text-muted">Mejor: {{ s.best }}</span></button>
      </div>
      <template v-else>
        <p class="font-mono text-[13px]" :class="thinking ? 'text-teal' : 'text-muted'" aria-live="polite">{{ thinking ? '> la máquina piensa…' : 'Te toca' }}</p>
        <div class="flex flex-wrap gap-2">
          <button class="btn-ghost" :disabled="thinking || analysing" @click="think">{{ analysing ? 'Analizando…' : '¿Qué piensa la máquina?' }}</button>
          <button class="btn-ghost" :disabled="thinking" @click="finish('loss', 'Te rendiste.')">Rendirse</button>
        </div>
      </template>
      <GameCoach v-if="!over" v-model="coach" game="chess" :coaching="coaching" />
      <ol v-if="lines.length" class="flex flex-col gap-1.5">
        <li v-for="l in lines" :key="l.first"><button class="flex w-full gap-3 rounded-xl border border-line bg-bg px-3 py-2 text-left font-mono text-[13px] hover:border-teal" @click="arrow = l.first"><b class="w-12 flex-none text-teal">{{ l.score }}</b>{{ l.text }}</button></li>
        <li class="text-[13px] text-muted">Ventaja en peones; positivo favorece a las blancas. M3 = mate en 3.</li>
      </ol>
      <ol class="flex max-h-56 flex-wrap gap-x-3 gap-y-1 overflow-y-auto font-mono text-[13px] text-muted"><li v-for="p in pairs" :key="p">{{ p }}</li></ol>
      <p class="text-[12px] text-muted">Motor: Stockfish 19 (<a class="underline" href="/stockfish/COPYING.txt" target="_blank">GPL-3</a>, <a class="underline" href="https://github.com/nmrugg/stockfish.js" target="_blank" rel="noopener">código fuente</a>).</p>
    </aside>
  </div>
</template>
