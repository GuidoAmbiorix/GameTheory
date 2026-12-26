<script setup lang="ts">
import { useSubjects } from '../useSubjects'

defineProps<{ free?: boolean; books?: boolean }>()
const model = defineModel<string>({ required: true })
const { languages, areas, titles } = useSubjects()
</script>

<template>
  <select v-model="model" class="field" required>
    <option value="" disabled>Elige…</option>
    <optgroup label="Idiomas"><option v-for="s in languages" :key="s.id" :value="s.id">{{ s.name }}</option></optgroup>
    <optgroup label="Especializaciones"><option v-for="s in areas" :key="s.id" :value="s.id">{{ s.name }}</option></optgroup>
    <optgroup v-if="books" label="Un libro"><option v-for="s in titles" :key="s.id" :value="s.id">{{ s.name }}</option></optgroup>
    <option v-if="free" value="libre:">Otra cosa</option>
  </select>
</template>
