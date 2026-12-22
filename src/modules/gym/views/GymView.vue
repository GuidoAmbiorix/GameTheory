<script setup lang="ts">
import { computed, defineAsyncComponent, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { db } from '@/db/database'
import { useLive } from '@/modules/shared/composables/useLive'
import { XP } from '@/modules/rpg/rules'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import { gymById } from '../registry'
import { GYM_LESSONS } from '../lessons'
import GymLesson from '../GymLesson.vue'
import { gymRows, recordGym, type GymResult } from '../records'
import { progressOf, tierOf } from '@/modules/games/progress'
import SchoolLink from '@/modules/school/SchoolLink.vue'
import LevelMap from '@/modules/games/components/LevelMap.vue'

const route = useRoute()
const id = computed(() => String(route.params.id))
const entry = computed(() => gymById(id.value))
const level = ref(1)
const track = ref(0)
const run = ref(0)
const won = ref<number | null>(null)
const learning = ref(false)
const lesson = computed(() => entry.value && GYM_LESSONS[entry.value.id])
const learned = useLive(async () => !!(await db.gameRecords.get(`${id.value}:lesson:base`)), true, () => id.value)
const Game = shallowRef()
watch(id, () => {
  track.value = 0
  won.value = null
  learning.value = false
  Game.value = entry.value && defineAsyncComponent(entry.value.load)
}, { immediate: true })

const rows = useLive(async () => (entry.value ? gymRows(entry.value.id) : []), [], () => id.value)
const recent = computed(() => rows.value.filter((r) => r.score !== undefined).slice(-6).reverse())
const concepts = useLive(async () => (await db.concepts.bulkGet(entry.value?.concepts ?? [])).filter((c) => !!c), [], () => id.value)
const count = computed(() => entry.value?.tracks[track.value]?.levels ?? 0)
const progress = computed(() => progressOf(rows.value, count.value, track.value))
const tier = computed(() => (count.value ? tierOf(level.value, count.value) : 0))
// Al entrar o cambiar de recorrido, se propone el último nivel abierto. Después manda el jugador.
let placed = ''
watch([rows, id, track], () => {
  const here = `${id.value}:${track.value}`
  if (placed === here || (rows.value.length && rows.value[0].game !== id.value)) return
  if (rows.value.length) placed = here
  level.value = progress.value.open
}, { immediate: true })
watch([level, track], () => (won.value = null))

async function finished(r: GymResult) {
  if (!entry.value) return
  await recordGym(entry.value.id, r, level.value, track.value, tier.value)
  won.value = r.stars ?? null
}
function go(to: number) {
  placed = `${id.value}:${track.value}`
  level.value = to
  run.value++
  won.value = null
}
const date = (iso: string) => new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
</script>

<template>
  <div v-if="entry" class="flex flex-col gap-6">
    <PageHeader :eyebrow="`gimnasio · ${entry.pace}`" :title="entry.name" :lede="entry.trains">
      <RouterLink to="/juegos" class="font-mono text-[12px] text-muted hover:text-teal">← sala de juegos</RouterLink>
    </PageHeader>
    <SchoolLink :id="id" />
    <button v-if="lesson" class="flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition hover:border-teal" :class="learned ? 'border-line' : 'border-teal bg-teal-soft'" :aria-expanded="learning" @click="learning = !learning">
      <span class="font-mono text-teal">{{ learned ? '✓' : '▶' }}</span>
      <span class="flex min-w-0 flex-1 flex-col"><b>Lección: {{ lesson.title }}</b><span class="text-[14px] text-muted">{{ learning ? 'Volver a practicar' : learned ? 'Repasar' : `Empieza por aquí · +${XP.lesson} XP` }}</span></span>
    </button>
    <GymLesson v-if="learning && lesson" :key="id" :game="entry.id" :lesson="lesson" @practice="learning = false" />
    <template v-else>
    <div v-if="count" class="flex flex-col gap-3">
      <div v-if="entry.tracks.length > 1" class="flex flex-wrap gap-2" role="group" aria-label="Recorrido">
        <button v-for="(t, k) in entry.tracks" :key="t.name" class="btn-ghost !py-1.5 text-[14px]" :class="track === k ? '!border-teal !bg-teal-soft !text-teal' : ''" :aria-pressed="track === k" @click="track = k">{{ t.name }}</button>
      </div>
      <LevelMap v-model="level" :count="count" :progress="progress" :hint="(k) => entry!.hint?.(k, track) ?? ''" />
    </div>
    <div v-if="won !== null" class="panel-hl flex flex-wrap items-center gap-3 p-4" role="status">
      <span class="text-2xl tracking-widest" :aria-label="`${won} de 3 estrellas`"><span v-for="s in 3" :key="s" class="star inline-block" :class="s <= won ? 'text-gold' : 'text-line'" :style="{ animationDelay: s * 120 + 'ms' }">★</span></span>
      <b class="text-lg">{{ won ? `Nivel ${level} superado` : 'Todavía no' }}</b>
      <span v-if="won" class="font-mono text-[12px] text-muted">+{{ XP.win * tier }} XP</span>
      <span class="ml-auto flex gap-2">
        <button class="btn-ghost" @click="go(level)">Repetir</button>
        <button v-if="won && level < count" class="btn-primary" @click="go(level + 1)">Nivel {{ level + 1 }} →</button>
      </span>
    </div>
    <div class="grid grid-cols-1 items-start gap-4" :class="entry.wide ? '' : 'lg:grid-cols-[minmax(0,1fr)_300px]'">
      <component :is="Game" :key="`${id}-${track}-${level}-${run}`" :level="level" :track="track" @finished="finished" />
      <aside class="grid gap-4" :class="entry.wide ? 'sm:grid-cols-2' : ''">
        <div class="card flex flex-col gap-2">
          <span class="eyebrow">// qué esperar</span>
          <p class="text-[14.5px] text-muted">{{ entry.evidence }}</p>
          <RouterLink to="/juegos/ciencia" class="font-mono text-[12px] text-teal hover:underline">ver las investigaciones →</RouterLink>
          <div v-if="concepts.length" class="flex flex-wrap gap-1.5">
            <RouterLink v-for="c in concepts" :key="c!.slug" :to="`/concepto/${c!.slug}`" class="pill border border-teal/40 bg-teal-soft text-teal hover:underline">{{ c!.term }}</RouterLink>
          </div>
        </div>
        <div v-if="recent.length" class="card flex flex-col gap-2">
          <span class="eyebrow">// tus últimas veces</span>
          <ul class="flex flex-col gap-1 font-mono text-[12.5px]">
            <li v-for="r in recent" :key="r.id" class="flex justify-between gap-2">
              <span class="text-muted">{{ date(r.at) }}<template v-if="r.data?.level"> · N{{ r.data.level }}</template></span>
              <span :class="r.result === 'win' ? 'text-teal' : ''">{{ entry.score(r.score!) }}</span>
            </li>
          </ul>
        </div>
      </aside>
    </div>
    </template>
  </div>
  <p v-else class="text-muted">Ese ejercicio no existe. <RouterLink to="/juegos" class="text-teal">Volver a la sala</RouterLink></p>
</template>

<style scoped>
.star { animation: star .45s cubic-bezier(.2, 1.6, .4, 1) backwards; }
@keyframes star { from { opacity: 0; transform: scale(0) rotate(-40deg); } }
@media (prefers-reduced-motion: reduce) { .star { animation: none; } }
</style>
