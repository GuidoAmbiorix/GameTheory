<script setup lang="ts">
import type { Course } from '../course'
import { hasVoice } from '../speak'

defineProps<{ course: Course }>()
</script>

<template>
  <details v-if="!hasVoice(course.voice)" class="soft-box bg-gold-soft">
    <summary class="cursor-pointer">Este dispositivo no tiene voz en {{ course.name.toLowerCase() }}. Cómo instalarla</summary>
    <ul class="mt-2 list-disc pl-5">
      <li><b>Windows:</b> Configuración, Hora e idioma, Voz, Agregar voces.</li>
      <li><b>Android:</b> Ajustes, busca «Texto a voz», y descarga el idioma.</li>
      <li><b>iPhone:</b> Ajustes, Accesibilidad, Contenido leído, Voces.</li>
    </ul>
    <p class="mt-2">Después cierra y abre la app. Mientras tanto puedes seguir leyendo.</p>
  </details>
</template>
