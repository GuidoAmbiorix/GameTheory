<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { listChapters } from '@/db/queries'
import type { EventRow, StudyKind } from '@/db/database'
import { dayOf, isDay, longDay } from '@/modules/shared/day'
import { deleteEvent, freshUid, listEvents, saveEvents, skipDay } from '../data'
import { moveOne, nextFree } from '../plan'
import { useSubjects } from '../useSubjects'
import DayPicker from './DayPicker.vue'
import SubjectSelect from './SubjectSelect.vue'

const props = defineProps<{ event?: EventRow; day: string }>()
const emit = defineEmits<{ (e: 'close'): void }>()
const { find } = useSubjects()
const e = props.event
const f = reactive({
  subject: e ? `${e.kind}:${e.ref ?? ''}` : '',
  title: e?.kind === 'libre' ? e.title : '',
  chapter: e?.chapter === undefined ? '' : String(e.chapter),
  day: e?.weekdays.length ? e.day : props.day,
  time: e?.time ?? '19:00',
  minutes: e?.minutes ?? 45,
  weekdays: [...(e?.weekdays ?? [])],
  until: e?.until ?? '',
})
const move = reactive({ day: props.day, time: e?.time ?? '19:00' })
const error = ref('')
const kind = computed(() => f.subject.split(':')[0] as StudyKind)
const ref_ = computed(() => f.subject.slice(f.subject.indexOf(':') + 1))
const chapters = useLive(async () => (kind.value === 'libro' ? listChapters(ref_.value) : []), [], () => f.subject)

async function save() {
  const title = kind.value === 'libre' ? f.title.trim() : find(f.subject)?.name
  if (!title) return void (error.value = 'Di qué vas a hacer.')
  if (!isDay(f.day)) return void (error.value = 'Elige una fecha.')
  if (!(f.minutes >= 5 && f.minutes <= 600)) return void (error.value = 'La duración va de 5 a 600 minutos.')
  if (f.until && f.until < f.day) return void (error.value = 'La fecha final es anterior a la primera.')
  await saveEvents([{
    uid: e?.uid ?? freshUid(), title, kind: kind.value, ...(ref_.value && { ref: ref_.value }),
    ...(kind.value === 'libro' && f.chapter !== '' && { chapter: Number(f.chapter) }),
    day: f.day, time: f.time, minutes: Math.round(f.minutes), weekdays: [...f.weekdays].sort(), ...(f.weekdays.length && f.until && { until: f.until }), skip: e?.skip ?? [], updatedAt: new Date().toISOString(),
  }])
  emit('close')
}
async function moveTo(day: string, time: string) {
  if (!e || !isDay(day)) return
  await saveEvents(moveOne(e, props.day, day, time, freshUid(), new Date().toISOString()))
  emit('close')
}
const recover = async () => moveTo(nextFree(await listEvents(), dayOf(new Date()) > props.day ? dayOf(new Date()) : props.day, move.time), move.time)
async function remove(all: boolean) {
  if (e) await (all ? deleteEvent(e.uid) : skipDay(e.uid, props.day))
  emit('close')
}
</script>

<template>
  <form class="panel-hl flex flex-col gap-5 p-5" @submit.prevent="save">
    <h2 class="text-2xl">{{ e ? e.title : 'Nuevo bloque' }}</h2>
    <fieldset v-if="e" class="flex flex-col gap-3 border-b border-line pb-5">
      <legend class="mb-2 font-semibold">Solo {{ longDay(day) }}</legend>
      <div class="flex flex-wrap items-end gap-2">
        <label class="flex flex-col gap-1 text-[15px]">Mover al<input v-model="move.day" type="date" class="field" /></label>
        <label class="flex flex-col gap-1 text-[15px]">Hora<input v-model="move.time" type="time" class="field" /></label>
        <button type="button" class="btn-ghost" @click="moveTo(move.day, move.time)">Mover</button>
        <button type="button" class="btn-ghost" @click="recover">Buscarle otro día</button>
        <button v-if="e.weekdays.length" type="button" class="btn-ghost" @click="remove(false)">Saltar ese día</button>
      </div>
    </fieldset>
    <div class="grid gap-4 sm:grid-cols-2">
      <label class="flex flex-col gap-1">Qué harás<SubjectSelect v-model="f.subject" free books @update:model-value="f.chapter = ''" /></label>
      <label v-if="kind === 'libre' && f.subject" class="flex flex-col gap-1">Nombre<input v-model="f.title" class="field" maxlength="80" /></label>
      <label v-if="kind === 'libro'" class="flex flex-col gap-1">Capítulo<select v-model="f.chapter" class="field"><option value="">El siguiente sin leer</option><option v-for="c in chapters" :key="c.number" :value="String(c.number)">{{ c.number === 0 ? 'Introducción' : c.number }}. {{ c.title }}</option></select></label>
      <label class="flex flex-col gap-1">{{ f.weekdays.length ? 'Desde el' : 'Día' }}<input v-model="f.day" type="date" class="field" required /></label>
      <label class="flex flex-col gap-1">Hora<input v-model="f.time" type="time" class="field" required /></label>
      <label class="flex flex-col gap-1">Minutos<input v-model.number="f.minutes" type="number" min="5" max="600" step="5" class="field" required /></label>
      <label v-if="f.weekdays.length" class="flex flex-col gap-1">Hasta el (opcional)<input v-model="f.until" type="date" class="field" /></label>
    </div>
    <div class="flex flex-col gap-1.5"><span>Repetir cada semana</span><DayPicker v-model="f.weekdays" /></div>
    <p v-if="error" class="text-red" role="alert">{{ error }}</p>
    <div class="flex flex-wrap gap-2"><button class="btn-primary">Guardar</button><button type="button" class="btn-ghost" @click="$emit('close')">Cancelar</button><button v-if="e" type="button" class="btn-ghost !text-red sm:ml-auto" @click="remove(true)">{{ e.weekdays.length ? 'Borrar todos' : 'Borrar' }}</button></div>
  </form>
</template>
