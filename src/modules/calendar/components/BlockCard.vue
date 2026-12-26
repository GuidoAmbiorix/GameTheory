<script setup lang="ts">
import { IconCheck } from '@tabler/icons-vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { courses } from '@/modules/languages/courses'
import { taskOf, toggleBlock, type Task } from '../data'
import type { Block } from '../plan'

const props = defineProps<{ block: Block; task?: boolean; editable?: boolean }>()
defineEmits<{ (e: 'edit'): void }>()
const task = useLive<Task | null>(async () => (props.task ? taskOf(props.block) : null), null, () => [props.block, courses.value])
</script>

<template>
  <div class="flex items-start gap-3 rounded border p-3" :class="block.done ? 'border-teal/50 bg-teal-soft' : 'border-line bg-surface'">
    <button type="button" class="mt-0.5 grid h-7 w-7 flex-none place-items-center rounded-full border-2" :class="block.done ? 'border-teal bg-teal text-bg' : 'border-muted hover:border-teal'" :aria-pressed="block.done" :aria-label="`${block.done ? 'Quitar la marca de' : 'Marcar como hecho'}: ${block.event.title}`" @click="toggleBlock(block.event.uid, block.day, !block.done)"><IconCheck v-if="block.done" :size="18" /></button>
    <span class="flex min-w-0 flex-1 flex-col">
      <span class="text-[14px] tabular-nums text-muted">{{ block.event.time }}, {{ block.event.minutes }} min</span>
      <span class="break-words font-semibold leading-snug">{{ block.event.title }}</span>
      <RouterLink v-if="task" :to="task.to" class="text-[15px] text-teal underline underline-offset-4">{{ task.text }}</RouterLink>
    </span>
    <button v-if="editable" type="button" class="flex-none text-[14px] text-muted underline underline-offset-4 hover:text-teal" :aria-label="`Cambiar ${block.event.title}`" @click="$emit('edit')">Cambiar</button>
  </div>
</template>
