<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import LessonPlayer from '../components/LessonPlayer.vue'
import { useGame } from '../useGame'

const route = useRoute()
const def = useGame(() => String(route.params.game))
const lesson = computed(() => def.value?.lessons.find((l) => l.id === route.params.lesson))
const next = computed(() => {
  const ls = def.value?.lessons ?? []
  const k = ls.findIndex((l) => l.id === route.params.lesson)
  return k >= 0 ? ls[k + 1] : undefined
})
</script>

<template>
  <div v-if="def && lesson" class="flex flex-col gap-4">
    <header class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <RouterLink :to="`/juegos/${def.id}`" class="eyebrow hover:underline">// {{ def.name }}</RouterLink>
      <h1 class="w-full text-[clamp(22px,4vw,32px)] font-bold">{{ lesson.title }}</h1>
    </header>
    <LessonPlayer :key="lesson.id" :def="def" :lesson="lesson" />
    <div class="flex justify-between gap-3">
      <RouterLink :to="`/juegos/${def.id}`" class="btn-ghost text-[14px]">← Lecciones</RouterLink>
      <RouterLink v-if="next" :to="`/juegos/${def.id}/leccion/${next.id}`" class="btn-ghost text-[14px]">Siguiente: {{ next.title }} →</RouterLink>
      <RouterLink v-else :to="`/juegos/${def.id}/jugar/2`" class="btn-primary text-[14px]">Jugar contra la máquina →</RouterLink>
    </div>
  </div>
  <p v-else class="font-mono text-[13px] text-teal">&gt; cargando lección…</p>
</template>
