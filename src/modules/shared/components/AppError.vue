<script setup lang="ts">
defineProps<{ title: string; message: string }>()
defineEmits<{ retry: []; rebuild: [] }>()
</script>

<template>
  <div class="mx-auto my-16 flex max-w-xl flex-col gap-4 rounded-2xl border-2 border-red bg-surface p-6">
    <h2 class="text-2xl font-bold">{{ title }}</h2>
    <p class="text-muted">{{ message }}</p>
    <div class="flex flex-wrap gap-2.5">
      <button class="btn-primary" @click="$emit('retry')">Reintentar</button>
      <button class="btn-ghost" @click="$emit('rebuild')">Reconstruir contenido</button>
    </div>
    <p class="text-sm text-muted">Reconstruir vuelve a cargar los libros. Tu progreso, notas y marcadores no se borran.</p>
  </div>
</template>
