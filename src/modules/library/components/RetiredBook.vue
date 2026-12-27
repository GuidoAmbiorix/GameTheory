<script setup lang="ts">
import { computed } from 'vue'
import { retired } from '@/content/retired'
import PageHeader from '@/modules/shared/components/PageHeader.vue'

const props = defineProps<{ slug: string }>()
const book = computed(() => retired[props.slug])
</script>

<template>
  <div class="flex flex-col items-start gap-4">
    <PageHeader :title="book ? 'Este libro ya no está' : 'Ese libro no existe'" :lede="book ? `Se quitó «${book.title}» porque otros libros de la biblioteca enseñan lo mismo. Tus notas y tu experiencia siguen guardadas.` : undefined" />
    <RouterLink to="/biblioteca" class="btn-primary">Ver la biblioteca</RouterLink>
  </div>
</template>
