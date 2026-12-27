<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { IconMicrophone, IconPlayerStop } from '@tabler/icons-vue'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import { recordLesson } from '@/modules/games/records'
import { dayOf } from '@/modules/shared/day'
import { useCharacterStore } from '@/stores/character'
import { artOf } from '../comicArt'
import SayButton from '../components/SayButton.vue'
import VoiceNote from '../components/VoiceNote.vue'
import type { Phrase } from '../course'
import { gameOf } from '../courses'
import { shuffle } from '../games/logic'
import { canHear, cancelHearing, hear, startRecording, stopHearing } from '../hear'
import { canSay, speak, stopSpeaking } from '../speak'
import { answersOf, askOf, fillSlot, judge, pick, planClass, put, remember, type Answer, type Beat, type Memory, type TalkLevel, type Tally, type Teacher, type Turn } from '../talk'
import { loadTalks, readMemory, saveMemory } from '../talks'
import { useCourse, useRoman } from '../useCourse'
import { lookup } from '../lookup'

const route = useRoute()
const { id, course, missing } = useCourse()
const roman = useRoman()
const character = useCharacterStore()
const level = computed(() => Number(route.params.level) || 1)

const content = shallowRef<TalkLevel>()
const teacher = shallowRef<Teacher>()
const memory = shallowRef<Memory>()
const lost = ref(false)
const recorded = ref(false)

type Help = 'ayuda' | 'pista' | 'nada'
type Way = 'voz' | 'grabar' | 'tocar'
const HELP: { id: Help; name: string; text: string }[] = [
  { id: 'ayuda', name: 'Con ayuda', text: 'Ves la frase y la dices.' },
  { id: 'pista', name: 'Con pista', text: 'Solo ves en español lo que quieres decir.' },
  { id: 'nada', name: 'Sin nada', text: 'Escuchas y contestas.' },
]
const canRecord = typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
const stored = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const help = ref<Help>((stored('gt-hablar') as Help) || 'ayuda')
watch(help, (v) => { try { localStorage.setItem('gt-hablar', v) } catch { /* sin almacenamiento */ } })
const way = ref<Way>(canHear() ? 'voz' : canRecord ? 'grabar' : 'tocar')
const chosenTalk = ref('')

const phase = ref<'puerta' | 'clase' | 'fin'>('puerta')
const beats = shallowRef<Beat[]>([])
const at = ref(0)
const face = ref<'oye' | 'piensa' | 'rie' | 'pista'>('oye')
const talking = ref(false)
const line = shallowRef<Phrase>()
const scene = ref('')
const note = ref('')
const heard = ref('')
const listening = ref(false)
const waiting = ref(false)
const turn = shallowRef<Turn>()
const options = shallowRef<Answer[]>([])
const touch = shallowRef<Answer[]>([])
const showLine = ref(false)
const showPhrase = ref(false)
const slow = ref(false)
const log = ref<{ who: string; t: string; es: string }[]>([])
const tally = shallowRef<Tally[]>([])
const query = ref('')
const results = computed(() => (course.value ? lookup(course.value, query.value) : []))
const auto = ref(false)

watch([course, level], async ([c, n]) => {
  if (!c) return
  const got = await loadTalks(c.id, n).catch(() => undefined)
  lost.value = !got
  recorded.value = !!got?.recorded
  content.value = got?.content
  teacher.value = got?.teacher
  memory.value = await readMemory(c.id)
}, { immediate: true })

const FACES = { oye: [12, 'rei-frio'], piensa: [11, 'rei-calcula'], rie: [1, 'rei-sonrie'], pista: [5, 'rei-callar'] } as const
const faces = Object.fromEntries(Object.entries(FACES).map(([k, [n, art]]) => [k, artOf('rei', n, art).still])) as Record<keyof typeof FACES, string | undefined>

let run = 0
let resolveInput: ((x: Input) => void) | undefined
type Input = { texts: string[] } | { answer: Answer; slot?: Phrase } | { wrong: true } | { skip: true }
class Stopped extends Error {}
const alive = (mine: number) => { if (mine !== run) throw new Stopped() }
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function says(p: Phrase, mine: number, mood?: typeof face.value) {
  line.value = p
  showLine.value = help.value !== 'nada' || !canSay(p.t, course.value!.voice)
  log.value.push({ who: teacher.value!.name, t: p.t, es: p.es })
  if (mood) face.value = mood
  await replay(mine)
}
async function replay(mine = run) {
  if (!line.value) return
  cancelHearing()
  talking.value = true
  // Si el teléfono no avisa de que terminó de hablar, la clase sigue.
  await Promise.race([speak(line.value.t, course.value!.voice, slow.value ? 0.65 : 0.9), sleep(3000 + line.value.t.length * 450)])
  if (mine === run) talking.value = false
  alive(mine)
}

const nameSlot = (): Phrase => ({ t: character.name, r: character.name, es: character.name })
const model = (a: Answer): Answer => {
  if (a.open) return { ...a, t: put(a.t, nameSlot().t), r: a.r?.replace('…', nameSlot().r!) }
  const slot = a.pool ? ((a.keep && memory.value?.[a.keep]) || pick(content.value!.pools[a.pool])) : undefined
  return { ...fillSlot(a, slot), also: undefined }
}

async function listen(alone = false) {
  if (listening.value) return stopHearing()
  if (!waiting.value) return
  stopSpeaking()
  talking.value = false
  heard.value = ''
  face.value = 'oye'
  listening.value = true
  const mine = run
  const got = await hear(course.value!.voice, (t) => (heard.value = t))
  if (mine !== run) return
  listening.value = false
  if (got.error) {
    auto.value = false
    if (got.error === 'no-speech' || got.error === 'aborted' || got.error === 'start') note.value = got.error === 'no-speech' ? 'No oí nada. Toca el micrófono y habla cerca del teléfono.' : ''
    // Safari exige un toque para abrir el micrófono: si se abrió solo, basta con tocarlo.
    else if (alone && got.error === 'not-allowed') note.value = ''
    else if (got.error === 'not-allowed' || got.error === 'audio-capture') note.value = 'El micrófono está cerrado. Ábrelo en los permisos de esta página o contesta tocando.'
    else {
      way.value = canRecord ? 'grabar' : 'tocar'
      note.value = 'Este navegador no puede entender tu voz en este momento. Puedes seguir así.'
    }
    return
  }
  auto.value = true
  face.value = 'piensa'
  resolveInput?.({ texts: got.texts })
}

/** Espera tu respuesta hasta que valga o decidas seguir. */
async function ask(t: Turn, mine: number, part: Beat['part'], rei?: Phrase): Promise<{ answer: Answer; slot?: Phrase }> {
  const answers = t.answers!
  turn.value = t
  options.value = answers.map(model)
  const others = shuffle([...content.value!.talks.flatMap(answersOf)].filter((a) => !a.pool && judge([a.t], answers, content.value!.pools, teacher.value!).kind === 'no'))
  touch.value = shuffle([...options.value, ...others.slice(0, Math.max(1, 3 - options.value.length))])
  showPhrase.value = help.value === 'ayuda'
  let tries = 0
  let helped = false
  heard.value = ''
  for (;;) {
    waiting.value = true
    if (auto.value && way.value === 'voz') { await sleep(250); alive(mine); listen(true) }
    const input = await new Promise<Input>((r) => (resolveInput = r))
    alive(mine)
    waiting.value = false
    if (help.value !== 'ayuda' && showPhrase.value) helped = true
    const done = (answer: Answer, first: boolean, slot?: Phrase) => {
      // En la lista queda la frase completa, con la pieza que tocaba.
      const full = slot ? { ...fillSlot(answer, slot), also: undefined } : (options.value[answers.indexOf(answer)] ?? answer)
      tally.value = [...tally.value, { answer: answer.open ? answer : { t: full.t, r: full.r, es: full.es, ...(answer.pool ? {} : { also: answer.also }) }, first }]
      log.value.push({ who: 'Tú', t: full.t, es: full.es })
      note.value = ''
      return { answer, slot }
    }
    if ('skip' in input) return done(answers[0], false)
    if ('answer' in input) return done(answers[options.value.indexOf(input.answer)], tries === 0 && !helped)
    const v = 'texts' in input ? judge(input.texts, answers, content.value!.pools, teacher.value!) : undefined
    if (v?.kind === 'bien') return done(v.answer!, tries === 0 && !helped, v.slot)
    if (v?.kind === 'no') {
      const mineAsk = askOf(input && 'texts' in input ? input.texts : [], teacher.value!)
      if (mineAsk) {
        note.value = ''
        if (mineAsk.do === 'slow') slow.value = true
        if (mineAsk.do === 'help') showPhrase.value = showLine.value = true
        if (mineAsk.reply) { await says(mineAsk.reply, mine, 'rie'); await sleep(500); alive(mine) }
        if (rei) await says(rei, mine, 'oye')
        continue
      }
    }
    tries++
    if (v?.kind === 'casi') {
      const lostWords = v.missing.filter(Boolean)
      const why = lostWords.map((w) => teacher.value!.why[w]).find(Boolean)
      note.value = lostWords.length ? `Casi. Te faltó «${lostWords.join(' ')}». ${why ?? ''}` : 'Casi. Dilo completo.'
    } else note.value = v ? 'Eso no lo entendí. Prueba otra vez.' : 'Esa no responde a lo que te dijo.'
    face.value = 'pista'
    if (tries >= 2 || part === 'Calentamiento') { showPhrase.value = true; slow.value = true }
    if (tries === 2 && rei) await replay(mine)
  }
}

async function begin() {
  const mine = ++run
  auto.value = false
  slow.value = false
  tally.value = []
  log.value = []
  at.value = 0
  const plan = planClass(content.value!, teacher.value!, memory.value!, new Date(), Math.random, chosenTalk.value)
  beats.value = plan.beats
  phase.value = 'clase'
  window.scrollTo?.({ top: 0 })
  const facts: Partial<Memory> = {}
  let pardoned = false
  try {
    for (const [i, beat] of plan.beats.entries()) {
      at.value = i
      let t: Turn | undefined = beat.turn
      while (t) {
        const now: Turn = t
        scene.value = now.scene ?? ''
        turn.value = undefined
        note.value = ''
        if (!now.say) line.value = undefined
        const slot = now.pool ? pick(content.value!.pools[now.pool]) : undefined
        const rei = now.say && fillSlot(pick(now.say), slot)
        if (rei) await says(rei, mine, 'oye')
        let go = now.go
        if (now.answers) {
          const got = await ask(now, mine, beat.part, rei)
          slow.value = false
          // Una vez por clase no te oye bien, como pasa en la calle.
          if (!pardoned && beat.part === 'Charla' && way.value === 'voz' && !got.answer.open && Math.random() < 0.35) {
            pardoned = true
            scene.value = 'No te oyó bien. Dilo otra vez.'
            const sorry = pick(teacher.value!.pardon)
            await says(sorry, mine, 'piensa')
            await ask({ answers: [got.answer] }, mine, beat.part, sorry)
          }
          if (got.answer.keep && got.slot) facts[got.answer.keep] = got.slot
          turn.value = undefined
          scene.value = ''
          await says(fillSlot(pick(got.answer.reply ?? teacher.value!.praise), got.slot ?? (got.answer.pool ? pieceOf(got.answer) : undefined)), mine, 'rie')
          await sleep(600)
          alive(mine)
          go = got.answer.go ?? go
        }
        t = go ? beat.talk?.turns[go] : undefined
      }
    }
    const day = dayOf(new Date())
    const next = remember(memory.value!, tally.value, facts, plan.talk.id, day)
    await saveMemory(id.value, next)
    await recordLesson(gameOf(id.value), `hablar:${day}`)
    memory.value = next
    chosenTalk.value = ''
    phase.value = 'fin'
    window.scrollTo?.({ top: 0 })
  } catch (e) {
    if (!(e instanceof Stopped)) throw e
  }
}
/** La pieza que mostraba la pantalla, cuando no la dijiste con tu voz. */
function pieceOf(a: Answer) {
  const shown = options.value.find((o) => o.go === a.go && o.pool === a.pool)?.t ?? ''
  return content.value!.pools[a.pool!].concat(memory.value?.[a.keep!] ?? []).find((p) => shown === put(a.t, p.t)) ?? content.value!.pools[a.pool!][0]
}
function give(x: Input) {
  if (!waiting.value) return
  cancelHearing()
  listening.value = false
  clearRecording()
  resolveInput?.(x)
}
function choose(a: Answer) {
  give(options.value.includes(a) ? { answer: a } : { wrong: true })
}
function slower() {
  slow.value = true
  replay().catch(() => undefined)
}
function leave() {
  run++
  stopSpeaking()
  cancelHearing()
  clearRecording()
  listening.value = talking.value = waiting.value = false
  phase.value = 'puerta'
}

// Grabar y comparar
const recording = ref(false)
const clip = ref('')
const saying = ref(0)
let endRecording: (() => Promise<string>) | undefined
function clearRecording() {
  if (recording.value) endRecording?.().then((u) => URL.revokeObjectURL(u))
  recording.value = false
  if (clip.value) URL.revokeObjectURL(clip.value)
  clip.value = ''
}
watch(turn, () => { saying.value = 0; clearRecording() })
async function record() {
  if (recording.value) {
    recording.value = false
    clip.value = await endRecording!()
    return
  }
  clearRecording()
  stopSpeaking()
  try {
    endRecording = await startRecording()
    recording.value = true
  } catch {
    way.value = 'tocar'
    note.value = 'El micrófono está cerrado. Contesta tocando.'
  }
}
onBeforeUnmount(() => { run++; stopSpeaking(); cancelHearing(); clearRecording() })

const good = computed(() => tally.value.filter((x) => x.first).length)
const weak = computed(() => [...new Map(tally.value.filter((x) => !x.first && !x.answer.open).map((x) => [x.answer.t, x.answer])).values()])
const harder = computed(() => (tally.value.length && good.value / tally.value.length >= 0.8 ? HELP[HELP.findIndex((h) => h.id === help.value) + 1] : undefined))
</script>

<template>
  <div v-if="course && content && teacher && memory" class="mx-auto flex w-full max-w-[720px] flex-col" :class="phase === 'clase' ? 'gap-4' : 'gap-6'">
    <!-- Antes de empezar -->
    <template v-if="phase === 'puerta'">
      <PageHeader title="Hablar" :lede="memory.classes ? `${teacher.name} te espera. Ya hicieron ${memory.classes} ${memory.classes === 1 ? 'clase' : 'clases'}.` : `Una clase de diez minutos con ${teacher.name}: te habla, le contestas en voz alta y te corrige.`">
        <RouterLink :to="`/idiomas/${id}`" class="order-first self-start text-[15px] text-teal underline underline-offset-4">{{ course.name }}</RouterLink>
      </PageHeader>
      <div class="portrait"><img v-if="faces.rie" :src="faces.rie" :alt="teacher.name" /></div>
      <p v-if="memory.gusto || memory.fails.length" class="soft-box bg-surface">
        <template v-if="memory.gusto">Recuerda que te gusta {{ memory.gusto.es }}. </template><template v-if="memory.fails.length">Hoy empiezan por lo que no salió: {{ memory.fails.length }} {{ memory.fails.length === 1 ? 'frase' : 'frases' }}.</template>
      </p>
      <fieldset class="flex flex-col gap-2">
        <legend class="mb-2 font-display text-xl font-semibold">¿Cuánta ayuda quieres?</legend>
        <label v-for="h in HELP" :key="h.id" class="card flex cursor-pointer items-center gap-3 !p-4" :class="help === h.id ? '!border-teal' : ''">
          <input v-model="help" type="radio" name="ayuda" :value="h.id" class="h-5 w-5 accent-[rgb(var(--gt-teal))]" /><span><b>{{ h.name }}.</b> {{ h.text }}</span>
        </label>
      </fieldset>
      <label class="flex flex-col gap-1">Charla de hoy
        <select v-model="chosenTalk" class="field"><option value="">Que elija {{ teacher.name }}</option><option v-for="t in content.talks" :key="t.id" :value="t.id">{{ t.title }}</option></select>
      </label>
      <label class="flex flex-col gap-1">Cómo contestas
        <select v-model="way" class="field"><option v-if="canHear()" value="voz">Hablando, y me corrige</option><option v-if="canRecord" value="grabar">Hablando, y me comparo</option><option value="tocar">Tocando, si no puedo hablar</option></select>
      </label>
      <VoiceNote v-if="!recorded" :course="course" />
      <button type="button" class="btn-primary !min-h-14 justify-center self-stretch text-lg" @click="begin">Empezar la clase</button>
      <p class="text-[15px] text-muted">
        <template v-if="way === 'voz'">Tu navegador convierte tu voz en texto y suele enviarla a su propio servicio, por ejemplo el de Google. Esta app no la guarda.</template>
        <template v-else-if="way === 'grabar'">Tu grabación no sale de este dispositivo y se borra al seguir.</template>
      </p>
      <p v-if="recorded" class="text-[15px] text-muted">Voz de {{ teacher.name }}: VOICEVOX:玄野武宏</p>
    </template>

    <!-- La clase -->
    <template v-else-if="phase === 'clase'">
      <div class="flex items-center gap-3">
        <span class="font-semibold">{{ beats[at].part }}</span>
        <span class="h-1.5 flex-1 overflow-hidden rounded bg-line" role="progressbar" :aria-valuenow="at" :aria-valuemax="beats.length" aria-label="Avance de la clase"><span class="block h-full bg-teal transition-all" :style="{ width: `${(at / beats.length) * 100}%` }"></span></span>
        <button type="button" class="min-h-11 px-2 text-muted underline underline-offset-4" @click="leave">Salir</button>
      </div>

      <div class="portrait small" :class="{ talking }">
        <img v-for="(src, k) in faces" v-show="face === k" :key="k" :src="src" :alt="face === k ? teacher.name : ''" />
        <span v-if="talking" class="waves" aria-hidden="true"><i v-for="n in 5" :key="n"></i></span>
      </div>

      <div class="flex min-h-[64px] flex-col items-center gap-1 text-center" aria-live="polite">
        <p v-if="scene" class="text-lg">{{ scene }}</p>
        <template v-if="line">
          <template v-if="showLine">
            <p class="text-[clamp(21px,5.6vw,28px)] font-semibold leading-snug" :lang="course.voice">{{ line.t }}</p>
            <p v-if="roman" class="text-muted">{{ line.r }}</p>
            <p v-if="help === 'ayuda' || showPhrase">{{ line.es }}</p>
          </template>
          <button v-else type="button" class="btn-ghost" @click="showLine = true">Ver lo que dijo</button>
        </template>
      </div>

      <section v-if="turn" class="flex flex-col items-center gap-4" aria-label="Tu respuesta">
        <p v-if="note" class="soft-box w-full bg-teal-soft" role="status">{{ note }}</p>

        <template v-if="way === 'tocar'">
          <button v-for="o in touch" :key="o.t" type="button" class="btn-ghost w-full flex-col !items-start !gap-0 !py-3 text-left" @click="choose(o)">
            <span class="text-lg" :lang="course.voice">{{ o.t }}</span><span v-if="roman" class="text-[14.5px] font-normal text-muted">{{ o.r }}</span><span v-if="showPhrase" class="text-[14.5px] font-normal">{{ o.es }}</span>
          </button>
        </template>
        <template v-else>
          <div v-if="help !== 'nada' || showPhrase || way === 'grabar'" class="w-full">
            <p class="mb-1 text-muted">{{ options.length > 1 ? 'Puedes decir una de estas:' : 'Di:' }}</p>
            <div v-for="(o, i) in options" :key="o.t" class="flex items-center gap-3 border-t border-line py-2.5">
              <input v-if="way === 'grabar' && options.length > 1" v-model="saying" type="radio" name="frase" :value="i" class="h-5 w-5 accent-[rgb(var(--gt-teal))]" :aria-label="o.es" />
              <span class="flex min-w-0 flex-1 flex-col">
                <template v-if="showPhrase"><span class="text-xl font-semibold" :lang="course.voice">{{ o.t }}</span><span v-if="roman" class="text-muted">{{ o.r }}</span></template>
                <span>{{ o.es }}</span>
              </span>
              <SayButton v-if="showPhrase" :text="o.t" :lang="course.voice" :slow="slow" />
            </div>
          </div>

          <template v-if="way === 'voz'">
            <button type="button" class="mic" :class="{ on: listening }" :disabled="!waiting" :aria-label="listening ? 'Terminé de hablar' : 'Hablar'" @click="listen()"><component :is="listening ? IconPlayerStop : IconMicrophone" :size="38" /></button>
            <p class="min-h-6 text-center" aria-live="polite"><span v-if="heard" :lang="course.voice">Te oí: {{ heard }}</span><span v-else class="text-muted">{{ listening ? 'Te escucho…' : talking ? `${teacher.name} está hablando` : 'Toca y habla' }}</span></p>
          </template>
          <template v-else>
            <button type="button" class="mic" :class="{ on: recording }" :aria-label="recording ? 'Parar' : 'Grabar'" @click="record"><component :is="recording ? IconPlayerStop : IconMicrophone" :size="38" /></button>
            <p v-if="!clip" class="text-muted">{{ recording ? 'Grabando. Toca para parar.' : 'Toca y dilo' }}</p>
            <template v-else>
              <audio :src="clip" controls class="w-full"></audio>
              <div class="flex flex-wrap justify-center gap-2">
                <SayButton :text="options[saying].t" :lang="course.voice" label="Oír la correcta" />
                <button type="button" class="btn-ghost" @click="record">Otra vez</button>
                <button type="button" class="btn-primary" @click="give({ answer: options[saying] })">Me salió</button>
              </div>
            </template>
          </template>
        </template>

        <div class="flex flex-wrap justify-center gap-2">
          <button v-if="line" type="button" class="btn-ghost" @click="slower">Más lento</button>
          <button v-if="!showPhrase" type="button" class="btn-ghost" @click="showPhrase = showLine = true">Dame la frase</button>
          <button type="button" class="btn-ghost" @click="give({ skip: true })">Seguir sin decirla</button>
          <button v-if="way === 'voz'" type="button" class="btn-ghost" @click="cancelHearing(); way = 'tocar'">Contestar tocando</button>
          <button v-else-if="canHear()" type="button" class="btn-ghost" @click="way = 'voz'">Contestar hablando</button>
        </div>
      </section>

      <details class="card !p-4">
        <summary class="cursor-pointer font-semibold">¿Cómo se dice…?</summary>
        <input v-model="query" class="field mt-3 w-full" type="search" placeholder="Escribe en español: agua, gracias…" aria-label="Buscar una frase en español" />
        <p v-if="query.trim().length > 1 && !results.length" class="mt-3 text-muted">Esa todavía no está en el curso.</p>
        <div v-for="p in results" :key="p.t" class="mt-2 flex items-center gap-3 border-t border-line pt-2"><SayButton :text="p.t" :lang="course.voice" /><span class="flex flex-col"><b :lang="course.voice">{{ p.t }}</b><span class="text-[15px] text-muted">{{ p.r }} · {{ p.es }}</span></span></div>
      </details>
      <details v-if="log.length" class="card !p-4">
        <summary class="cursor-pointer font-semibold">Lo que han hablado</summary>
        <p v-for="(l, i) in log" :key="i" class="mt-2 border-t border-line pt-2"><b>{{ l.who }}:</b> <span :lang="course.voice">{{ l.t }}</span> <span class="text-muted">{{ l.es }}</span></p>
      </details>
    </template>

    <!-- Al terminar -->
    <template v-else>
      <div class="portrait"><img v-if="faces.rie" :src="faces.rie" :alt="teacher.name" /></div>
      <PageHeader title="Clase terminada" :lede="`${good} de ${tally.length} respuestas te salieron a la primera.`" />
      <section v-if="weak.length" class="flex flex-col">
        <h2 class="mb-2 text-2xl">Mañana empiezan por aquí</h2>
        <div v-for="a in weak" :key="a.t" class="flex items-center gap-3 border-t border-line py-2.5"><SayButton :text="a.t" :lang="course.voice" /><span class="flex min-w-0 flex-col"><b class="text-lg" :lang="course.voice">{{ a.t }}</b><span class="text-[15px] text-muted">{{ a.r }} · {{ a.es }}</span></span></div>
      </section>
      <p v-if="harder" class="soft-box bg-teal-soft">Te salió casi todo. Prueba la próxima clase «{{ harder.name.toLowerCase() }}». <button type="button" class="text-teal underline underline-offset-4" @click="help = harder.id; phase = 'puerta'">Cambiar</button></p>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-primary" @click="phase = 'puerta'">Otra clase</button>
        <RouterLink :to="`/idiomas/${id}`" class="btn-ghost">Volver al curso</RouterLink>
      </div>
    </template>
  </div>
  <div v-else-if="missing || lost" class="flex flex-col items-start gap-4"><PageHeader title="Todavía no hay clase para este nivel" /><RouterLink :to="missing ? '/especializacion/idiomas' : `/idiomas/${id}`" class="btn-ghost">Volver</RouterLink></div>
  <p v-else class="text-muted">Abriendo la clase…</p>
</template>

<style scoped>
.portrait { position: relative; overflow: hidden; border-radius: 10px; aspect-ratio: 16 / 10; background: #0d1420; }
.small { aspect-ratio: 2 / 1; }
.portrait img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 24%; }
.small img { object-position: 50% 48%; }
.talking img { animation: speak 1.1s ease-in-out infinite; }
.waves { position: absolute; bottom: 14px; left: 50%; display: flex; align-items: flex-end; gap: 5px; height: 30px; transform: translateX(-50%); }
.waves i { width: 5px; height: 100%; border-radius: 3px; background: rgb(var(--gt-teal)); transform-origin: bottom; animation: wave 0.7s ease-in-out infinite alternate; }
.waves i:nth-child(2n) { animation-delay: -0.35s; }
.waves i:nth-child(3n) { animation-delay: -0.55s; }
.mic { display: grid; place-items: center; width: 92px; height: 92px; border-radius: 50%; background: rgb(var(--gt-teal)); color: rgb(var(--gt-bg)); }
.mic:disabled { opacity: 0.4; }
.mic.on { background: #b3382c; color: #fff; animation: pulse 1.2s ease-out infinite; }
@keyframes speak { 50% { transform: scale(1.018); } }
@keyframes wave { from { transform: scaleY(0.2); } to { transform: scaleY(1); } }
@keyframes pulse { from { box-shadow: 0 0 0 0 rgb(179 56 44 / 0.55); } to { box-shadow: 0 0 0 22px rgb(179 56 44 / 0); } }
@media (prefers-reduced-motion: reduce) { .talking img, .waves i, .mic.on { animation: none; } }
</style>
