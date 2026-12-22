<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { IconPlayerSkipBack, IconChevronLeft, IconChevronRight, IconPlayerSkipForward, IconEye } from '@tabler/icons-vue'
import { db } from '@/db/database'
import { useLive } from '@/modules/shared/composables/useLive'
import type { GameDef, Lesson } from '../types'
import { recordGuess, recordLesson } from '../records'

const props = defineProps<{ def: GameDef; lesson: Lesson }>()

const i = ref(0)
/** Pausas ya resueltas (respondidas o saltadas). */
const revealed = ref(new Set<number>())
const feedback = ref<{ ok: boolean; text: string } | null>(null)

const states = computed(() => {
  const a = props.def.adapter
  const out = [a.initial(props.lesson.setup)]
  for (const s of props.lesson.steps) out.push(a.apply(out[out.length - 1], s.move))
  return out
})
const total = computed(() => props.lesson.steps.length)
const last = computed(() => (i.value > 0 ? props.lesson.steps[i.value - 1] : null))
const next = computed(() => props.lesson.steps[i.value])
const asking = computed(() => !!next.value?.ask && !revealed.value.has(i.value))
const done = computed(() => i.value === total.value)
const history = computed(() => props.lesson.steps.slice(0, i.value).map((s, k) => props.def.adapter.label(s.move, states.value[k])))

const conceptSlugs = computed(() => last.value?.concepts ?? [])
const concepts = useLive(
  async () => (await db.concepts.bulkGet(conceptSlugs.value)).map((c, k) => ({ slug: conceptSlugs.value[k], term: c?.term, linked: !!c })),
  [] as { slug: string; term?: string; linked: boolean }[],
  () => conceptSlugs.value,
)

function go(to: number) {
  feedback.value = null
  i.value = Math.max(0, Math.min(total.value, to))
}
function forward() {
  if (asking.value) return
  go(i.value + 1)
}
function reveal() {
  revealed.value.add(i.value)
  go(i.value + 1)
}

async function onMove(move: unknown) {
  if (!asking.value || !next.value) return
  const a = props.def.adapter
  const ok = [next.value.move, ...(next.value.accept ?? [])].some((m) => a.same(m, move))
  const step = i.value
  revealed.value.add(step)
  i.value = step + 1
  if (ok) {
    const first = await recordGuess(props.def.id, props.lesson.id, step)
    feedback.value = { ok: true, text: first ? '¡Bien visto! +40 XP' : '¡Bien visto!' }
  } else {
    feedback.value = { ok: false, text: `Tú: ${a.label(move, states.value[step])}. Mira por qué se jugó otra cosa.` }
  }
}

watch(done, (d) => d && recordLesson(props.def.id, props.lesson.id))

function onKey(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
  if (e.key === 'ArrowRight') forward()
  else if (e.key === 'ArrowLeft') go(i.value - 1)
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
    <div class="flex min-w-0 flex-col gap-3">
      <div class="card relative flex min-h-[280px] items-center justify-center overflow-x-auto !p-3 sm:!p-5" :class="asking ? '!border-teal/70 shadow-[0_0_24px_rgba(163,230,53,.15)]' : ''">
        <component :is="def.Board" :state="states[i]" :interactive="asking" @move="onMove" />
      </div>
      <div class="flex items-center gap-2">
        <button class="btn-ghost !px-2.5" aria-label="Al inicio" :disabled="i === 0" @click="go(0)"><IconPlayerSkipBack :size="18" /></button>
        <button class="btn-ghost !px-2.5" aria-label="Jugada anterior" :disabled="i === 0" @click="go(i - 1)"><IconChevronLeft :size="18" /></button>
        <div class="flex min-w-0 flex-1 flex-col gap-1">
          <span class="block h-1.5 overflow-hidden rounded-full bg-line">
            <span class="block h-full rounded-full bg-teal transition-[width]" :style="{ width: (i / total) * 100 + '%' }"></span>
          </span>
          <span class="font-mono text-[11px] text-muted">{{ i }} / {{ total }}</span>
        </div>
        <button v-if="asking" class="btn-ghost text-[13px]" @click="reveal"><IconEye :size="16" /> Ver jugada</button>
        <button v-else class="btn-ghost !px-2.5" aria-label="Jugada siguiente" :disabled="done" @click="forward"><IconChevronRight :size="18" /></button>
        <button class="btn-ghost !px-2.5" aria-label="Al final" :disabled="done || asking" @click="go(total)"><IconPlayerSkipForward :size="18" /></button>
      </div>
    </div>

    <aside class="card flex flex-col gap-3 !p-4 sm:!p-5">
      <span class="eyebrow">// {{ lesson.concept }}</span>
      <template v-if="asking">
        <h2 class="text-xl font-bold">{{ next?.prompt ?? '¿Qué jugarías tú?' }}</h2>
        <p class="text-[15px] text-muted">Haz tu jugada en el tablero. Si aciertas ganas experiencia; si no, verás la jugada y la razón.</p>
      </template>
      <template v-else-if="last">
        <p v-if="feedback" class="rounded-lg px-3 py-2 font-mono text-[13px]" :class="feedback.ok ? 'bg-teal-soft text-teal' : 'bg-gold-soft text-gold'">{{ feedback.text }}</p>
        <h2 class="font-mono text-[15px] font-bold text-teal">{{ history[history.length - 1] }}</h2>
        <p class="text-[15.5px] leading-relaxed">{{ last.text }}</p>
        <div v-if="concepts.length" class="flex flex-wrap gap-1.5">
          <template v-for="c in concepts" :key="c.slug">
            <RouterLink v-if="c.linked" :to="`/concepto/${c.slug}`" class="pill border border-teal/40 bg-teal-soft text-teal hover:underline">{{ c.term }}</RouterLink>
          </template>
        </div>
      </template>
      <template v-else>
        <h2 class="text-xl font-bold">{{ lesson.title }}</h2>
        <p class="text-[15.5px] leading-relaxed">{{ lesson.summary }}</p>
        <p class="font-mono text-[12px] text-muted">→ avanza con ▶ o la flecha derecha</p>
      </template>
      <div v-if="done" class="panel-hl mt-1 flex flex-col gap-1 p-3">
        <span class="font-mono text-[11px] uppercase tracking-wider text-teal">Lo que te llevas · +100 XP</span>
        <p class="text-[15px]">{{ lesson.takeaway }}</p>
      </div>
      <ol v-if="history.length" class="mt-auto flex max-h-40 flex-wrap gap-1.5 overflow-y-auto border-t border-line pt-3 font-mono text-[12px] text-muted">
        <li v-for="(h, k) in history" :key="k">
          <button class="rounded px-1.5 py-0.5 hover:text-teal" :class="k === i - 1 ? 'bg-teal-soft text-teal' : ''" @click="go(k + 1)">{{ k + 1 }}. {{ h }}</button>
        </li>
      </ol>
    </aside>
  </div>
</template>
