<script setup lang="ts">
import { computed, ref } from 'vue'
import { ideasOf, moduleOf, type Idea, type School } from './types'

const props = defineProps<{ school: School; done: Set<string> }>()

// Lugar de cada rama según cuántas hay: en el sentido del reloj, empezando arriba a la derecha.
const SPOTS: Record<number, [number, number, 1 | -1][]> = {
  4: [[700, 170, 1], [700, 450, 1], [420, 450, -1], [420, 170, -1]],
  5: [[690, 105, 1], [715, 310, 1], [690, 515, 1], [430, 450, -1], [430, 170, -1]],
}
const ideas = computed(() => ideasOf(props.school))
const picked = ref(ideas.value[0].id)
/** Modo memoria: los nombres se tapan y se destapan al tocarlos. */
const hide = ref(false)
const seen = ref(new Set<string>())
const idea = computed(() => ideas.value.find((i) => i.id === picked.value)!)
const known = (i: Idea) => props.done.has(i.module)
const covered = (i: Idea) => hide.value && !seen.value.has(i.id)
const total = computed(() => ideas.value.filter(known).length)
const practice = (i: Idea) => `/juegos/${props.school.id}/escuela/${i.module}`

const map = computed(() => props.school.branches.map((b, j) => {
  const [x, y, d] = SPOTS[props.school.branches.length][j]
  return { ...b, x, y, d, trunk: `M560 310C${560 + d * 60} 310 ${x - d * 70} ${y} ${x} ${y}`, nodes: b.ideas.map((i, k) => { const ny = y - (b.ideas.length - 1) * 23 + k * 46; const nx = x + d * 85; return { ...i, x: nx, y: ny, path: `M${x + d * 24} ${y}C${x + d * 55} ${y} ${x + d * 50} ${ny} ${nx} ${ny}` } }) }
}))
function open(i: Idea) {
  picked.value = i.id
  seen.value = new Set(seen.value).add(i.id)
}
function toggle() {
  hide.value = !hide.value
  seen.value = new Set()
}
</script>

<template>
  <section class="flex flex-col gap-3">
    <div class="flex flex-wrap items-center gap-3">
      <h2 class="text-2xl font-bold">Mapa mental</h2>
      <span class="font-mono text-[12px] text-muted">{{ total }} / {{ ideas.length }} ideas dominadas</span>
      <button class="btn-ghost ml-auto !py-1.5 text-[14px]" :aria-pressed="hide" @click="toggle">{{ hide ? 'Mostrar todo' : 'Tapar y recordar' }}</button>
    </div>
    <p v-if="hide" class="text-[15px] text-muted">Di en voz alta qué idea va en cada hueco antes de tocarlo. {{ seen.size }} de {{ ideas.length }} destapadas.</p>

    <div class="grid gap-4">
      <!-- Pantalla ancha: mapa radial -->
      <svg viewBox="-10 0 1150 625" class="card hidden w-full !p-0 md:block" role="group" :aria-label="`Mapa mental ${school.word}`">
        <g fill="none" stroke-linecap="round">
          <template v-for="b in map" :key="b.letter">
            <path :d="b.trunk" class="stroke-teal" stroke-width="5" opacity=".6" />
            <path v-for="n in b.nodes" :key="n.id" :d="n.path" :class="known(n) ? 'stroke-teal' : 'stroke-line'" stroke-width="2.5" />
          </template>
        </g>
        <circle cx="560" cy="310" r="62" class="fill-teal" />
        <text x="560" y="307" text-anchor="middle" class="fill-bg" font-size="25" font-weight="700">{{ school.word }}</text>
        <text x="560" y="329" text-anchor="middle" class="fill-bg" font-size="13">mi turno</text>
        <g v-for="b in map" :key="b.letter">
          <circle :cx="b.x" :cy="b.y" r="27" class="fill-surface stroke-teal" stroke-width="3" />
          <text :x="b.x" :y="b.y + 8" text-anchor="middle" class="fill-teal" font-size="24" font-weight="700">{{ b.letter }}</text>
          <text :x="b.x" :y="b.y + 49" text-anchor="middle" class="fill-ink" font-size="19" font-weight="700">{{ b.name }}</text>
          <g v-for="n in b.nodes" :key="n.id" class="node cursor-pointer" role="button" tabindex="0" :aria-label="covered(n) ? 'Idea tapada' : n.title" :aria-pressed="picked === n.id" @click="open(n)" @keydown.enter="open(n)" @keydown.space.prevent="open(n)">
            <rect :x="b.d > 0 ? n.x : n.x - 318" :y="n.y - 18" width="318" height="36" rx="10" :class="picked === n.id ? 'fill-teal-soft stroke-teal' : known(n) ? 'fill-surface stroke-teal' : 'fill-surface stroke-line'" stroke-width="1.5" />
            <text :x="(b.d > 0 ? n.x : n.x - 318) + 13" :y="n.y + 6.5" font-size="19" :class="covered(n) ? 'fill-muted' : 'fill-ink'">{{ covered(n) ? '¿ … ?' : n.title }}</text>
            <text v-if="known(n)" :x="(b.d > 0 ? n.x + 318 : n.x) - 20" :y="n.y + 6" font-size="15" class="fill-teal">✓</text>
          </g>
        </g>
      </svg>
      <!-- Móvil: el mismo mapa como árbol -->
      <div class="flex flex-col gap-4 md:hidden">
        <div v-for="b in school.branches" :key="b.letter" class="flex gap-3">
          <div class="flex flex-col items-center"><b class="grid h-11 w-11 place-items-center rounded-full border-2 border-teal bg-teal-soft text-xl text-teal">{{ b.letter }}</b><span class="w-0.5 flex-1 bg-teal/40"></span></div>
          <div class="flex min-w-0 flex-1 flex-col gap-1.5">
            <b class="text-lg leading-tight">{{ b.name }}</b><span class="text-[14px] text-muted">{{ b.question }}</span>
            <template v-for="i in b.ideas" :key="i.id">
              <button class="rounded-lg border px-3 py-2 text-left text-[15px]" :class="picked === i.id ? 'border-teal bg-teal-soft' : known(i) ? 'border-teal/60 bg-surface' : 'border-line bg-surface'" :aria-expanded="picked === i.id" @click="open(i)">{{ covered(i) ? '¿ … ?' : i.title }}<span v-if="known(i)" class="float-right text-teal">✓</span></button>
              <div v-if="picked === i.id && !covered(i)" class="rounded-lg bg-bg p-3 text-[15px]"><b class="text-teal">{{ i.rule }}</b><p class="mt-1">{{ i.why }}</p><p v-if="i.value" class="mt-1 font-mono text-[12px] text-gold">{{ i.value }}</p><RouterLink :to="practice(i)" class="mt-1 inline-block font-mono text-[12px] text-teal underline">practicar: {{ moduleOf(school, i.module)?.title }} →</RouterLink></div>
            </template>
          </div>
        </div>
      </div>

      <aside class="card hidden flex-col gap-3 !p-5 md:flex" aria-live="polite">
        <p v-if="covered(idea)" class="text-muted">Toca una idea tapada cuando la hayas dicho.</p>
        <template v-else>
          <span class="eyebrow">// {{ school.branches[idea.branch].question }}</span>
          <h3 class="text-xl font-bold">{{ idea.title }}</h3>
          <p class="text-[17px] font-bold text-teal">{{ idea.rule }}</p>
          <p class="text-[15.5px]">{{ idea.why }}</p>
          <p v-if="idea.value" class="self-start rounded-lg bg-gold-soft px-3 py-2 text-[14px]"><b class="text-gold">Dato:</b> {{ idea.value }}</p>
          <RouterLink :to="practice(idea)" class="btn-ghost self-start">Practicar: {{ moduleOf(school, idea.module)?.title }}</RouterLink>
        </template>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.node:focus-visible { outline: none; }
.node:focus-visible rect { stroke: #a3e635; stroke-width: 3; }
.node:hover rect { stroke: #a3e635; }
</style>
