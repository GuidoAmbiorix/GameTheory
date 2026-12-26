<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { addDays, dayOf, daysBetween, isDay, shortDate } from '@/modules/shared/day'
import { courses } from '@/modules/languages/courses'
import { levelLoads, savePlan } from '../data'
import { hours, makePlan, paceOf } from '../plan'
import { useSubjects } from '../useSubjects'
import DayPicker from './DayPicker.vue'
import SubjectSelect from './SubjectSelect.vue'

const props = defineProps<{ subject?: string }>()
const emit = defineEmits<{ (e: 'close'): void }>()
const { find } = useSubjects()
const today = dayOf(new Date())
const f = reactive({ subject: props.subject ?? '', level: 0, end: '', occasion: '', time: '07:00', minutes: 45, weekdays: [1, 2, 3, 4, 5] })
const error = ref('')
const all = useLive(async () => {
  const [kind, id] = f.subject.split(':')
  return kind === 'idioma' || kind === 'ruta' ? levelLoads(kind, id) : []
}, [], () => [f.subject, courses.value])
/** Sin nivel elegido, la ruta completa. */
const loads = computed(() => all.value.filter((l) => !f.level || l.n <= f.level))
const total = computed(() => loads.value.reduce((n, l) => n + l.minutes, 0))
const ready = computed(() => total.value > 0 && isDay(f.end) && f.end > today && f.weekdays.length > 0 && f.minutes >= 5)
const draft = computed(() => {
  const s = find(f.subject)
  if (!ready.value || !s) return null
  return makePlan({ kind: s.kind, ref: s.ref, name: s.name, start: today, end: f.end, time: f.time, minutes: f.minutes, weekdays: f.weekdays, levels: loads.value, occasion: f.occasion.trim() || undefined }, new Date().toISOString())
})
const pace = computed(() => (draft.value ? paceOf(total.value, [{ ...draft.value.event, until: undefined }], today, f.end) : null))
/** Hasta qué nivel alcanza el tiempo, dejando un margen para repasar. */
const fits = computed(() => {
  let sum = 0
  return loads.value.filter((l) => (sum += l.minutes) <= (pace.value?.planned ?? 0) * 0.9).pop()?.n ?? 0
})
/** Minutos por sesión que harían falta para llegar. */
const need = computed(() => (pace.value?.planned ? Math.ceil((f.minutes * total.value) / pace.value.planned / 5) * 5 : 0))

async function save() {
  if (!draft.value) return void (error.value = 'Elige qué estudiar, una fecha futura y al menos un día.')
  await savePlan(draft.value.event, draft.value.goals)
  emit('close')
}
</script>

<template>
  <form class="panel-hl flex flex-col gap-5 p-5" @submit.prevent="save">
    <h2 class="text-2xl">Plan con fecha</h2>
    <div class="grid gap-4 sm:grid-cols-2">
      <label class="flex flex-col gap-1">Qué quieres dominar<SubjectSelect v-model="f.subject" @update:model-value="f.level = 0" /></label>
      <label v-if="all.length" class="flex flex-col gap-1">Hasta el nivel<select v-model.number="f.level" class="field"><option :value="0">Todos</option><option v-for="l in all" :key="l.n" :value="l.n">{{ l.n }}. {{ l.title }}</option></select></label>
      <label class="flex flex-col gap-1">Para qué fecha<input v-model="f.end" type="date" class="field" :min="addDays(today, 1)" required /></label>
      <label class="flex flex-col gap-1">Qué pasa ese día (opcional)<input v-model="f.occasion" class="field" maxlength="80" placeholder="Viaje a Japón" /></label>
      <label class="flex flex-col gap-1">Hora<input v-model="f.time" type="time" class="field" required /></label>
      <label class="flex flex-col gap-1">Minutos por día<input v-model.number="f.minutes" type="number" min="5" max="600" step="5" class="field" required /></label>
    </div>
    <div class="flex flex-col gap-1.5"><span>Días</span><DayPicker v-model="f.weekdays" /></div>
    <div v-if="pace && draft" class="flex flex-col gap-3" aria-live="polite">
      <p v-if="pace.ok"><b class="text-teal">Alcanza.</b> Faltan {{ hours(total) }} y tienes {{ hours(pace.planned) }} en {{ Math.round(daysBetween(today, f.end) / 7) }} semanas. El último tramo queda para repasar.</p>
      <template v-else>
        <p><b class="text-red">No alcanza.</b> Faltan {{ hours(total) }} y solo caben {{ hours(pace.planned) }}.</p>
        <div class="flex flex-wrap gap-2"><button v-if="fits" type="button" class="btn-ghost" @click="f.level = fits">Llegar hasta el nivel {{ fits }}</button><button v-if="need <= 600" type="button" class="btn-ghost" @click="f.minutes = need">Estudiar {{ need }} min por día</button><button v-if="pace.finish" type="button" class="btn-ghost" @click="f.end = pace.finish">Pasarlo al {{ shortDate(pace.finish) }}</button></div>
      </template>
      <ul class="flex flex-col"><li v-for="g in draft.goals" :key="g.uid" class="flex justify-between gap-4 border-t border-line py-1.5 text-[15.5px]"><span>{{ g.title }}</span><span class="flex-none tabular-nums text-muted">{{ shortDate(g.day) }}</span></li></ul>
    </div>
    <p v-if="error" class="text-red" role="alert">{{ error }}</p>
    <div class="flex flex-wrap gap-2"><button class="btn-primary" :disabled="!draft">Crear el plan</button><button type="button" class="btn-ghost" @click="$emit('close')">Cancelar</button></div>
  </form>
</template>
