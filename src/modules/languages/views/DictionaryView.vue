<script setup lang="ts">
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import NovelHelp from '../components/NovelHelp.vue'
import { useNovel } from '../novels'
import { useCourse } from '../useCourse'

const { id, course, missing, state } = useCourse()
const { novel, failed, marks, read, letters, mark } = useNovel(() => id.value, () => course.value?.novel, () => state.value?.done)
</script>

<template>
  <div v-if="course && novel && state" class="flex flex-col gap-6">
    <PageHeader title="Tu diccionario" :lede="`Las palabras de ${course.name} que ya pasaron por tu historia, con sus letras y kanji.`"><RouterLink :to="`/idiomas/${id}`" class="text-[15px] text-teal underline underline-offset-4">Volver al curso</RouterLink></PageHeader>
    <NovelHelp :course="course" :novel="novel" :read="read" :marks="marks" :letters="letters" @mark="mark" />
  </div>
  <div v-else-if="missing || failed" class="flex flex-col items-start gap-4"><PageHeader title="Este idioma aún no tiene diccionario" /><RouterLink :to="`/idiomas/${id}`" class="btn-ghost">Volver</RouterLink></div>
  <p v-else class="text-muted">Abriendo el diccionario…</p>
</template>
