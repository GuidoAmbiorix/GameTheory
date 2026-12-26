<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { courses } from '@/modules/languages/courses'
import { dayOf, daysBetween, isDay, shortDate } from '@/modules/shared/day'
import type { StudyKind } from '@/db/database'
import { deleteGoal, freshUid, goalStates, levelLoads, saveGoals, type GoalState } from '../data'
import { hours } from '../plan'
import { useSubjects } from '../useSubjects'
import SubjectSelect from './SubjectSelect.vue'

const { find } = useSubjects()
const states = useLive<GoalState[]>(() => goalStates(), [], () => courses.value)
const today = dayOf(new Date())
const open = ref(false)
const error = ref('')
const f = reactive({ subject: '', level: '', title: '', day: '' })
const levels = useLive(async () => {
  const [kind, id] = f.subject.split(':')
  return kind === 'idioma' || kind === 'ruta' ? levelLoads(kind, id) : []
}, [], () => [f.subject, courses.value])
const at = () => new Date().toISOString()

async function add() {
  const [kind, id] = f.subject.split(':') as [StudyKind, string]
  const name = kind === 'libre' ? f.title.trim() : find(f.subject)?.name
  if (!name || !isDay(f.day)) return void (error.value = 'Falta la meta o la fecha.')
  const level = Number(f.level) || undefined
  const title = kind === 'libro' ? `Terminar ${name}` : level ? `${name}, nivel ${level}: ${levels.value[level - 1].title}` : kind === 'libre' ? name : `Terminar ${name}`
  await saveGoals([{ uid: freshUid(), title, kind, ...(id && { ref: id }), ...(level && { level }), day: f.day, updatedAt: at() }])
  Object.assign(f, { subject: '', level: '', title: '', day: '' })
  error.value = ''
  open.value = false
}
const patch = (s: GoalState, change: { day?: string; doneAt?: string }) => saveGoals([{ ...s.goal, ...change, updatedAt: at() }])
function when(day: string) {
  const n = daysBetween(today, day)
  return n < 0 ? 'fecha pasada' : n === 0 ? 'hoy' : n === 1 ? 'mañana' : n < 60 ? `en ${n} días` : `en ${Math.round(n / 7)} semanas`
}
</script>

<template>
  <section class="flex flex-col gap-3" aria-labelledby="metas">
    <div class="flex items-center justify-between gap-3"><h2 id="metas" class="text-[26px]">Metas</h2><button type="button" class="btn-ghost" :aria-expanded="open" @click="open = !open">{{ open ? 'Cerrar' : 'Añadir meta' }}</button></div>
    <form v-if="open" class="panel-hl grid gap-4 p-5 sm:grid-cols-2" @submit.prevent="add">
      <label class="flex flex-col gap-1">Meta<SubjectSelect v-model="f.subject" free books @update:model-value="f.level = ''" /></label>
      <label v-if="f.subject === 'libre:'" class="flex flex-col gap-1">Nombre<input v-model="f.title" class="field" maxlength="100" /></label>
      <label v-if="levels.length" class="flex flex-col gap-1">Hasta el nivel<select v-model="f.level" class="field"><option value="">Completa</option><option v-for="l in levels" :key="l.n" :value="String(l.n)">{{ l.n }}. {{ l.title }}</option></select></label>
      <label class="flex flex-col gap-1">Para el<input v-model="f.day" type="date" class="field" :min="today" required /></label>
      <p v-if="error" class="text-red sm:col-span-2" role="alert">{{ error }}</p>
      <button class="btn-primary self-end justify-self-start">Guardar meta</button>
    </form>
    <p v-if="!states.length && !open" class="text-muted">Aún no tienes metas. Un plan con fecha las crea por ti, una por nivel.</p>
    <ul class="flex flex-col">
      <li v-for="s in states" :key="s.goal.uid" class="flex flex-col gap-1 border-t border-line py-3">
        <div class="flex flex-wrap items-baseline justify-between gap-x-4"><b :class="s.done ? 'text-teal' : ''">{{ s.done ? '✓ ' : '' }}{{ s.goal.title }}</b><span class="tabular-nums text-muted">{{ shortDate(s.goal.day) }}, {{ when(s.goal.day) }}</span></div>
        <template v-if="!s.done && s.pace && s.remaining !== null">
          <p v-if="s.pace.ok" class="text-[15.5px]">Vas a tiempo: faltan {{ hours(s.remaining) }} y tienes {{ hours(s.pace.planned) }} agendadas.</p>
          <p v-else class="text-[15.5px]">Faltan {{ hours(s.remaining) }}. Agenda {{ hours(s.pace.missing) }} más por semana<template v-if="s.pace.finish">, o <button type="button" class="text-teal underline underline-offset-4" @click="patch(s, { day: s.pace.finish })">muévela al {{ shortDate(s.pace.finish) }}</button></template>.</p>
        </template>
        <div class="flex gap-4 text-[14.5px]">
          <button v-if="s.remaining === null" type="button" class="text-teal underline underline-offset-4" @click="patch(s, { doneAt: s.goal.doneAt ? undefined : at() })">{{ s.goal.doneAt ? 'Volver a abrir' : 'Cumplida' }}</button>
          <button type="button" class="text-muted underline underline-offset-4 hover:text-red" @click="deleteGoal(s.goal.uid)">Quitar</button>
        </div>
      </li>
    </ul>
  </section>
</template>
