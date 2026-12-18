<script setup lang="ts">
import type { Idea } from '@/content/schema'
import DiagramView from './DiagramView.vue'
import { chipBg, colorAt, softBg } from '../colors'

const props = defineProps<{ idea: Idea; index: number }>()
const color = colorAt(props.index)
</script>

<template>
  <article class="card flex min-w-0 flex-col gap-3">
    <div class="flex items-center gap-3.5">
      <span class="chip" :class="chipBg[color]">{{ index + 1 }}</span>
      <h3 class="text-[19px] font-bold">{{ idea.title }}</h3>
    </div>
    <p class="text-[16px]">{{ idea.story }}</p>
    <DiagramView v-if="idea.diagram" :diagram="idea.diagram" />
    <p class="soft-box bg-bg"><b class="text-violet">En palabras simples:</b> {{ idea.simple }}</p>
    <div class="soft-box" :class="softBg[color]">
      <b class="mb-1 block font-mono text-[11.5px] uppercase tracking-wider">Lección</b>
      {{ idea.lesson }}
    </div>
    <p class="border-t border-dashed border-line pt-2.5 text-[15px] text-muted"><b class="text-ink">En tu vida:</b> {{ idea.life }}</p>
    <span v-if="idea.crossRef" class="font-mono text-[12px] text-muted">{{ idea.crossRef }}</span>
  </article>
</template>
