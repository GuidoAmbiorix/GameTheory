<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import { IconArrowsMaximize, IconArrowsMinimize, IconChevronLeft, IconChevronRight, IconTextDecrease, IconTextIncrease } from '@tabler/icons-vue'
import type { ChapterRow } from '@/db/database'
import type { Concept } from '@/content/schema'
import ChapterPages from './ChapterPages.vue'
import { pageCount, pageFromRatio, pageLabel, pagesEquivalent, ratioOf, shownPct, spreadStart } from './pages'

const props = defineProps<{ bookTitle: string; chapter: ChapterRow; label: string; terms: Concept[]; missions: Set<number>; startRatio: number; big?: boolean }>()
const emit = defineEmits<{
  (e: 'position', ratio: number, seen: number, pagesEq: number): void
  (e: 'end'): void
  (e: 'toggleBig'): void
  (e: 'mission', idea: number, done: boolean): void
}>()

const FONT_SIZES = [15.5, 17, 19, 21.5, 24]
const FONT_KEY = 'gt-font'
const wide = useMediaQuery('(min-width: 1024px)')
const perSpread = computed(() => (wide.value ? 2 : 1))
const pad = computed(() => (wide.value ? (props.big ? 72 : 48) : 22))

const stage = ref<HTMLElement>()
const flow = ref<HTMLElement>()
const fontStep = ref(readFont())
// En grande la letra crece con la página, para que las líneas no queden demasiado largas.
const fontPx = computed(() => FONT_SIZES[fontStep.value] * (props.big ? (wide.value ? 1.2 : 1.08) : 1))
const colW = ref(0)
const gap = computed(() => pad.value * 2)
const total = ref(1)
const page = ref(0)
const ready = ref(false)
let ratio = props.startRatio

const offset = computed(() => spreadStart(page.value, perSpread.value) * (colW.value + gap.value))
const lastVisible = computed(() => Math.min(total.value - 1, spreadStart(page.value, perSpread.value) + perSpread.value - 1))
const pct = computed(() => shownPct(spreadStart(page.value, perSpread.value), lastVisible.value, total.value))
const leftNum = computed(() => spreadStart(page.value, perSpread.value) + 1)

function readFont() {
  try {
    const v = Number(localStorage.getItem(FONT_KEY) ?? 1)
    return v >= 0 && v < FONT_SIZES.length ? v : 1
  } catch {
    return 1
  }
}
// Papel, sepia o noche: se recuerda en este dispositivo.
const TONES = [{ id: 'papel', label: 'Papel' }, { id: 'sepia', label: 'Sepia' }, { id: 'noche', label: 'Noche' }] as const
type Tone = (typeof TONES)[number]['id']
const TONE_KEY = 'gt-papel'
const tone = ref<Tone>(readTone())
function readTone(): Tone {
  try {
    return TONES.find((t) => t.id === localStorage.getItem(TONE_KEY))?.id ?? 'papel'
  } catch {
    return 'papel'
  }
}
function setTone(t: Tone) {
  tone.value = t
  try {
    localStorage.setItem(TONE_KEY, t)
  } catch {
    /* sin almacenamiento */
  }
}
function setFont(step: number) {
  fontStep.value = Math.min(FONT_SIZES.length - 1, Math.max(0, step))
  try {
    localStorage.setItem(FONT_KEY, String(fontStep.value))
  } catch {
    /* sin almacenamiento */
  }
}

/** Mide el texto en columnas y recoloca la página según la proporción leída. */
function layout() {
  const el = stage.value
  if (!el || !flow.value) return
  const n = perSpread.value
  colW.value = (el.getBoundingClientRect().width - gap.value * (n - 1)) / n
  nextTick(() => {
    if (!flow.value) return
    total.value = pageCount(flow.value.scrollWidth, colW.value, gap.value)
    page.value = spreadStart(pageFromRatio(ratio, total.value), n)
    ready.value = true
    report()
  })
}

/** Solo pasar página cambia la posición; recolocar el texto (letra, tamaño, pantalla) la conserva. */
function moved() {
  ratio = ratioOf(spreadStart(page.value, perSpread.value), total.value)
  report()
}

function report() {
  const chars = flow.value?.textContent?.length ?? 0
  emit('position', ratio, ratioOf(lastVisible.value, total.value), pagesEquivalent(chars))
  if (lastVisible.value >= total.value - 1) emit('end')
}

// Animación de hoja: una lámina de papel gira sobre el lomo mientras cambia el texto.
const flip = ref<'next' | 'prev' | null>(null)
const flipKey = ref(0)
function go(dir: 1 | -1) {
  const target = spreadStart(page.value, perSpread.value) + dir * perSpread.value
  if (target < 0 || target > total.value - 1) return
  flip.value = dir === 1 ? 'next' : 'prev'
  flipKey.value++
  page.value = target
  moved()
}

function onKey(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(1) }
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(-1) }
}

// Deslizar y tocar los bordes. Los botones y enlaces del texto no pasan página.
let start: { x: number; y: number } | null = null
let swiped = false
function onDown(e: PointerEvent) {
  start = { x: e.clientX, y: e.clientY }
  swiped = false
}
function onUp(e: PointerEvent) {
  if (!start) return
  const dx = e.clientX - start.x
  const dy = e.clientY - start.y
  start = null
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) {
    swiped = true
    go(dx < 0 ? 1 : -1)
  }
}
function onClick(e: MouseEvent) {
  if (swiped) return
  if ((e.target as HTMLElement).closest('button, a, input, textarea, table')) return
  if (window.getSelection()?.toString()) return
  const box = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const x = (e.clientX - box.left) / box.width
  if (x < 0.28) go(-1)
  else if (x > 0.72) go(1)
}

// Si el foco (Tab o un clic) cae en un elemento de otra página, el navegador desplaza el escenario.
// Ese desplazamiento se convierte en cambio de página y el escenario vuelve a 0.
function onStageScroll() {
  const el = stage.value
  if (!el || (!el.scrollLeft && !el.scrollTop)) return
  const target = Math.round((offset.value + el.scrollLeft) / (colW.value + gap.value))
  el.scrollLeft = 0
  el.scrollTop = 0
  const p = spreadStart(Math.min(total.value - 1, Math.max(0, target)), perSpread.value)
  if (p !== spreadStart(page.value, perSpread.value)) {
    page.value = p
    moved()
  }
}

let ro: ResizeObserver | undefined
onMounted(() => {
  window.addEventListener('keydown', onKey)
  ro = new ResizeObserver(() => layout())
  if (stage.value) ro.observe(stage.value)
  document.fonts?.ready.then(() => layout())
  layout()
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  ro?.disconnect()
})
watch([fontPx, perSpread, () => props.chapter], () => layout(), { flush: 'post' })
// Al marcar una misión el texto no cambia de largo: no hace falta recalcular.
</script>

<template>
  <div class="flex flex-col gap-3" :class="big ? 'mx-auto h-full max-w-[1500px]' : ''">
    <div
      class="book paper relative w-full select-text overflow-hidden rounded-[6px] lg:rounded-[10px]"
      :style="{ '--pad': pad + 'px' }"
      :class="[tone, big ? 'min-h-0 flex-1' : wide ? 'h-[min(calc(100dvh-270px),860px)] min-h-[460px]' : 'h-[calc(100dvh-300px)] min-h-[380px]']"
      @pointerdown="onDown"
      @pointerup="onUp"
      @click="onClick"
    >
      <!-- Cabeceras y números de página -->
      <template v-if="wide">
        <span class="running left-[var(--pad)]">{{ bookTitle }}</span>
        <span class="running right-[var(--pad)] text-right">{{ chapter.title }}</span>
        <span class="folio left-[var(--pad)]">{{ leftNum }}</span>
        <span v-if="leftNum < total" class="folio right-[var(--pad)] text-right">{{ leftNum + 1 }}</span>
        <div class="spine" aria-hidden="true"></div>
      </template>
      <template v-else>
        <span class="running left-[22px] right-[22px] text-center">{{ label }} · {{ chapter.title }}</span>
        <span class="folio left-0 right-0 text-center">{{ leftNum }}</span>
      </template>

      <div ref="stage" class="absolute overflow-hidden" @scroll="onStageScroll" :style="{ left: pad + 'px', right: pad + 'px', top: '46px', bottom: '42px' }">
        <div
          ref="flow"
          class="h-full transition-opacity duration-300"
          :class="ready ? 'opacity-100' : 'opacity-0'"
          :style="{
            columnCount: perSpread,
            columnGap: gap + 'px',
            columnFill: 'auto',
            fontSize: fontPx + 'px',
            transform: `translateX(-${offset}px)`,
          }"
        >
          <ChapterPages :chapter="chapter" :label="label" :terms="terms" :missions="missions" @mission="(i, d) => emit('mission', i, d)">
            <template #end><slot name="end" /></template>
          </ChapterPages>
        </div>
      </div>

      <div v-if="flip" :key="flipKey" class="sheet" :class="[flip, wide ? 'wide' : 'narrow']" aria-hidden="true" @animationend="flip = null"></div>
    </div>

    <!-- Barra de lectura -->
    <div class="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
    <div class="flex gap-1" role="group" aria-label="Color del papel">
      <button v-for="t in TONES" :key="t.id" class="rounded-[3px] border px-3.5 py-1.5 text-[14px] transition" :class="tone === t.id ? 'border-teal text-ink' : 'border-transparent text-muted hover:text-ink'" :aria-pressed="tone === t.id" @click="setTone(t.id)">{{ t.label }}</button>
    </div>
      <button data-big class="btn-ghost !px-3 !py-1.5 text-[14px]" @click="emit('toggleBig')">
        <component :is="big ? IconArrowsMinimize : IconArrowsMaximize" :size="16" /> {{ big ? 'Salir' : 'Leer en grande' }}
      </button>
    </div>
    <div class="flex items-center gap-2 sm:gap-3">
      <button class="btn-ghost !px-2.5" aria-label="Página anterior" :disabled="page === 0" @click="go(-1)"><IconChevronLeft :size="18" /></button>
      <div class="flex min-w-0 flex-1 flex-col gap-1">
        <span class="block h-1.5 overflow-hidden rounded-full bg-line" role="progressbar" :aria-valuenow="pct" aria-valuemin="0" aria-valuemax="100">
          <span class="block h-full rounded-full bg-teal transition-[width] duration-300" :style="{ width: pct + '%' }"></span>
        </span>
        <span class="flex justify-between text-[13px] text-muted">
          <span>{{ pageLabel(leftNum - 1, lastVisible, total) }}</span><span>{{ pct }}%</span>
        </span>
      </div>
      <button class="btn-ghost !px-2.5" aria-label="Letra más pequeña" :disabled="fontStep === 0" @click="setFont(fontStep - 1)"><IconTextDecrease :size="18" /></button>
      <button class="btn-ghost !px-2.5" aria-label="Letra más grande" :disabled="fontStep === FONT_SIZES.length - 1" @click="setFont(fontStep + 1)"><IconTextIncrease :size="18" /></button>
      <button class="btn-ghost !px-2.5" aria-label="Página siguiente" :disabled="lastVisible >= total - 1" @click="go(1)"><IconChevronRight :size="18" /></button>
    </div>
  </div>
</template>

<style scoped>
.book {
  background-color: rgb(var(--gt-surface));
  background-image:
    radial-gradient(120% 90% at 50% 40%, transparent 60%, rgba(120, 90, 50, 0.12) 100%),
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .45 0 0 0 0 .35 0 0 0 0 .2 0 0 0 .07 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  box-shadow:
    0 1px 0 rgba(255, 255, 255, 0.06) inset,
    0 0 0 1px rgba(0, 0, 0, 0.25),
    3px 3px 0 -1px var(--edge-1), 6px 6px 0 -2px var(--edge-2),
    0 24px 60px rgba(0, 0, 0, 0.55),
    0 0 40px rgba(214,168,100, 0.04);
  touch-action: pan-y;
  cursor: default;
}
.spine {
  position: absolute; inset: 0 auto 0 50%; width: 90px; transform: translateX(-50%); pointer-events: none;
  background: linear-gradient(90deg, transparent, rgba(90, 65, 30, 0.08) 38%, rgba(60, 40, 15, 0.22) 50%, rgba(90, 65, 30, 0.08) 62%, transparent);
}
.running {
  position: absolute; top: 16px; max-width: calc(50% - 70px); overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
  font-family: 'Instrument Sans', sans-serif; font-size: 12px; color: rgb(var(--gt-muted));
}
.running.text-center { max-width: none; }
.folio { position: absolute; bottom: 14px; font-family: Literata, Georgia, serif; font-size: 12.5px; color: rgb(var(--gt-muted)); }
.sheet {
  position: absolute; top: 0; bottom: 0; pointer-events: none; backface-visibility: hidden;
  background: linear-gradient(90deg, rgba(0, 0, 0, 0.1), rgb(var(--gt-surface)) 18%, rgb(var(--gt-surface)) 85%, rgba(0, 0, 0, 0.12));
  box-shadow: 0 0 30px rgba(0, 0, 0, 0.25);
}
.sheet.wide.next { left: 50%; right: 0; transform-origin: left center; animation: turn-next 0.55s ease-in-out forwards; }
.sheet.wide.prev { left: 0; right: 50%; transform-origin: right center; animation: turn-prev 0.55s ease-in-out forwards; }
.sheet.narrow.next { left: 0; right: 0; transform-origin: left center; animation: turn-next-narrow 0.45s ease-in forwards; }
.sheet.narrow.prev { left: 0; right: 0; transform-origin: left center; animation: turn-prev-narrow 0.45s ease-out forwards; }
@keyframes turn-next { from { transform: perspective(1800px) rotateY(0); } to { transform: perspective(1800px) rotateY(-180deg); } }
@keyframes turn-prev { from { transform: perspective(1800px) rotateY(0); } to { transform: perspective(1800px) rotateY(180deg); } }
@keyframes turn-next-narrow { from { transform: perspective(1400px) rotateY(0); opacity: 1; } to { transform: perspective(1400px) rotateY(-95deg); opacity: 0.4; } }
@keyframes turn-prev-narrow { from { transform: perspective(1400px) rotateY(-95deg); opacity: 0.4; } to { transform: perspective(1400px) rotateY(0); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .sheet { display: none; } }
</style>
