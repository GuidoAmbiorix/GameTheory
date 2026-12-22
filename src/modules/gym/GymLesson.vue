<script setup lang="ts">
import { computed, ref } from 'vue'
import type { GymId } from '@/db/database'
import { recordGuess, recordLesson } from '@/modules/games/records'
import type { MiniLesson } from './lessons'

const props = defineProps<{ game: GymId; lesson: MiniLesson }>()
defineEmits<{ (e: 'practice'): void }>()
const k = ref(0)
const picked = ref<number | null>(null)
const xp = ref(false)
const step = computed(() => props.lesson.steps[k.value])
const done = computed(() => k.value >= props.lesson.steps.length)

async function pick(i: number) {
  if (picked.value !== null || !step.value.ask) return
  picked.value = i
  xp.value = i === step.value.ask.answer && (await recordGuess(props.game, 'base', k.value))
}
function next() {
  k.value++
  picked.value = null
  xp.value = false
  if (done.value) recordLesson(props.game, 'base')
}
</script>

<template>
  <section class="card flex max-w-3xl flex-col gap-4 !p-5" aria-live="polite">
    <div class="flex gap-1.5" aria-hidden="true"><span v-for="(_, i) in lesson.steps" :key="i" class="h-1.5 flex-1 rounded-full" :class="i < k ? 'bg-teal' : i === k ? 'bg-teal/50' : 'bg-line'"></span></div>
    <template v-if="!done">
      <p class="text-[17px]">{{ step.text }}</p>
      <template v-if="step.ask">
        <h2 class="text-xl font-bold">{{ step.ask.q }}</h2>
        <div class="flex flex-col gap-2">
          <button v-for="(o, i) in step.ask.options" :key="o" class="btn-ghost !font-normal text-left" :disabled="picked !== null" :class="picked === null ? '' : i === step.ask.answer ? '!border-teal !bg-teal-soft !opacity-100' : i === picked ? '!border-red !opacity-100' : ''" @click="pick(i)">{{ o }}</button>
        </div>
        <p v-if="picked !== null" class="rounded-xl p-3" :class="picked === step.ask.answer ? 'bg-teal-soft' : 'bg-gold-soft'"><b :class="picked === step.ask.answer ? 'text-teal' : 'text-gold'">{{ picked === step.ask.answer ? `Bien visto.${xp ? ' +40 XP.' : ''}` : 'No exactamente.' }}</b> {{ step.ask.why }}</p>
      </template>
      <button class="btn-primary self-start" :disabled="!!step.ask && picked === null" @click="next">Seguir</button>
    </template>
    <template v-else>
      <span class="eyebrow">// lo que te llevas</span>
      <p class="text-[17px]">{{ lesson.takeaway }}</p>
      <button class="btn-primary self-start" @click="$emit('practice')">Practicar</button>
    </template>
  </section>
</template>
