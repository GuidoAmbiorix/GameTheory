<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { useRoute } from 'vue-router'
import { IconChevronLeft, IconChevronRight, IconDownload, IconPlus } from '@tabler/icons-vue'
import { db } from '@/db/database'
import { useLive } from '@/modules/shared/composables/useLive'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import { addDays, dateOf, dayOf, longDay, mondayOf } from '@/modules/shared/day'
import BlockCard from '../components/BlockCard.vue'
import EventForm from '../components/EventForm.vue'
import GoalList from '../components/GoalList.vue'
import PlanForm from '../components/PlanForm.vue'
import { doneBlocks, listEvents } from '../data'
import { blocksOn, hours, monthTitle, toIcs, weekdayNames, type Block } from '../plan'

const route = useRoute()
const today = dayOf(new Date())
const cursor = ref(today)
const mode = ref<'semana' | 'mes'>('semana')
const events = useLive(listEvents, [])
const done = useLive(doneBlocks, new Set<string>())
const goals = useLive(() => db.goals.toArray(), [])
const planSubject = typeof route.query.plan === 'string' ? route.query.plan : undefined
const form = ref<{ type: 'plan' } | { type: 'event'; day: string; block?: Block } | null>(planSubject ? { type: 'plan' } : null)
const formEl = ref<HTMLElement>()

const days = computed(() => {
  if (mode.value === 'semana') return Array.from({ length: 7 }, (_, i) => addDays(mondayOf(cursor.value), i))
  const first = mondayOf(`${cursor.value.slice(0, 7)}-01`)
  const last = dayOf(new Date(dateOf(cursor.value).getFullYear(), dateOf(cursor.value).getMonth() + 1, 0, 12))
  const out: string[] = []
  for (let d = first; d <= last || out.length % 7; d = addDays(d, 1)) out.push(d)
  return out
})
const cells = computed(() => days.value.map((day) => ({ day, blocks: blocksOn(events.value, day, done.value), goals: goals.value.filter((g) => g.day === day && !g.doneAt) })))
const title = computed(() => (mode.value === 'mes' ? monthTitle(cursor.value) : `${dateOf(days.value[0]).toLocaleDateString('es', { day: 'numeric', month: 'short' })} al ${dateOf(days.value[6]).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })}`))
const week = computed(() => {
  const all = cells.value.flatMap((c) => c.blocks)
  const sum = (bs: Block[]) => bs.reduce((n, b) => n + b.event.minutes, 0)
  return { done: sum(all.filter((b) => b.done)), total: sum(all) }
})

function step(n: number) {
  if (mode.value === 'semana') return void (cursor.value = addDays(cursor.value, 7 * n))
  const d = dateOf(cursor.value)
  cursor.value = dayOf(new Date(d.getFullYear(), d.getMonth() + n, 1, 12))
}
async function show(f: NonNullable<typeof form.value>) {
  form.value = null
  await nextTick()
  form.value = f
  await nextTick()
  formEl.value?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })
}
function openDay(day: string) {
  cursor.value = day
  mode.value = 'semana'
}
function download() {
  const url = URL.createObjectURL(new Blob([toIcs(events.value, goals.value, new Date())], { type: 'text/calendar' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'the-society.ics'
  a.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div class="flex flex-col gap-9">
    <PageHeader title="Calendario" lede="Decide qué lees y qué estudias, a qué hora y para cuándo.">
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-primary" @click="show({ type: 'plan' })">Crear un plan con fecha</button>
        <button type="button" class="btn-ghost" @click="show({ type: 'event', day: cursor })"><IconPlus :size="18" /> Añadir bloque</button>
      </div>
    </PageHeader>

    <div v-if="form" ref="formEl" class="scroll-mt-20">
      <PlanForm v-if="form.type === 'plan'" :subject="planSubject" @close="form = null" />
      <EventForm v-else :key="`${form.block?.event.uid}${form.day}`" :day="form.day" :event="form.block?.event" @close="form = null" />
    </div>

    <section class="flex flex-col gap-4" aria-label="Agenda">
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" class="btn-ghost !px-2.5" :aria-label="`${mode === 'mes' ? 'Mes' : 'Semana'} anterior`" @click="step(-1)"><IconChevronLeft :size="18" /></button>
        <button type="button" class="btn-ghost !px-2.5" :aria-label="`${mode === 'mes' ? 'Mes' : 'Semana'} siguiente`" @click="step(1)"><IconChevronRight :size="18" /></button>
        <h2 class="mx-1 text-xl first-letter:uppercase">{{ title }}</h2>
        <button v-if="cursor !== today" type="button" class="text-[15px] text-teal underline underline-offset-4" @click="cursor = today">Hoy</button>
        <div class="ml-auto flex" role="group" aria-label="Vista"><button v-for="m in ['semana', 'mes'] as const" :key="m" type="button" class="btn-ghost" :class="mode === m ? '!border-teal !text-teal' : ''" :aria-pressed="mode === m" @click="mode = m">{{ m === 'semana' ? 'Semana' : 'Mes' }}</button></div>
      </div>

      <div v-if="mode === 'semana'" class="flex flex-col">
        <p v-if="week.total" class="mb-2 text-muted">{{ hours(week.done) }} hechos de {{ hours(week.total) }} esta semana.</p>
        <div v-for="c in cells" :key="c.day" class="grid gap-x-5 gap-y-2 border-t border-line py-3 sm:[grid-template-columns:150px_minmax(0,1fr)]">
          <div class="flex items-start justify-between gap-2 sm:flex-col">
            <h3 class="font-body text-[16px] font-semibold first-letter:uppercase" :class="c.day === today ? 'text-teal' : ''">{{ longDay(c.day) }}</h3>
            <button type="button" class="text-[14px] text-muted underline underline-offset-4 hover:text-teal" :aria-label="`Añadir un bloque el ${longDay(c.day)}`" @click="show({ type: 'event', day: c.day })">Añadir</button>
          </div>
          <div class="flex flex-col gap-2">
            <p v-for="g in c.goals" :key="g.uid" class="rounded border border-red/60 bg-red-soft px-3 py-2"><b>Meta:</b> {{ g.title }}</p>
            <BlockCard v-for="b in c.blocks" :key="b.event.uid" :block="b" :task="c.day === today" editable @edit="show({ type: 'event', day: c.day, block: b })" />
            <p v-if="!c.blocks.length && !c.goals.length" class="text-[15px] text-muted">Libre</p>
          </div>
        </div>
      </div>

      <div v-else class="grid grid-cols-7 gap-px overflow-hidden rounded border border-line bg-line">
        <span v-for="d in [1, 2, 3, 4, 5, 6, 0]" :key="d" class="bg-bg py-1 text-center text-[13px] text-muted">{{ weekdayNames[d] }}</span>
        <button v-for="c in cells" :key="c.day" type="button" class="flex min-h-[64px] flex-col gap-1 bg-surface p-1.5 text-left hover:bg-teal-soft sm:min-h-[92px]" :class="c.day.slice(0, 7) === cursor.slice(0, 7) ? '' : 'opacity-45'" :aria-label="`${longDay(c.day)}: ${c.blocks.length} bloques, ${c.goals.length} metas`" @click="openDay(c.day)">
          <span class="text-[14px] tabular-nums" :class="c.day === today ? 'font-bold text-teal' : ''">{{ Number(c.day.slice(8)) }}</span>
          <span v-if="c.goals.length" class="truncate rounded-sm bg-red px-1 text-[12px] font-semibold text-bg">Meta</span>
          <span v-for="b in c.blocks.slice(0, 2)" :key="b.event.uid" class="truncate rounded-sm px-1 text-[12px]" :class="b.done ? 'bg-teal text-bg' : 'bg-line'"><span class="mr-1 hidden sm:inline">{{ b.event.time }}</span>{{ b.event.title }}</span>
          <span v-if="c.blocks.length > 2" class="text-[12px] text-muted">+{{ c.blocks.length - 2 }}</span>
        </button>
      </div>
    </section>

    <GoalList />

    <section class="card flex flex-col items-start gap-3 !p-5">
      <h2 class="text-xl">Avisos en tu teléfono</h2>
      <p class="text-muted">Descarga tu agenda y ábrela con Google Calendar, Apple u Outlook: te avisará 10 minutos antes de cada bloque. Si cambias algo aquí, vuelve a descargarla.</p>
      <button type="button" class="btn-ghost" :disabled="!events.length && !goals.length" @click="download"><IconDownload :size="18" /> Descargar agenda</button>
    </section>
  </div>
</template>
