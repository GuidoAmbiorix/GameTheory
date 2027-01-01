<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useLive } from '@/modules/shared/composables/useLive'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import ProgressBar from '@/modules/shared/components/ProgressBar.vue'
import { COURSE_IDS, courses, courseState, loadCourses, type CourseState } from '../courses'

// Con un solo idioma no hay nada que elegir: se entra directo.
const router = useRouter()
onMounted(() => (COURSE_IDS.length === 1 ? router.replace(`/idiomas/${COURSE_IDS[0]}`) : loadCourses()))
const states = useLive<CourseState[]>(() => Promise.all(courses.value.map((c) => courseState(c))), [], () => courses.value)
</script>

<template>
  <div v-if="COURSE_IDS.length > 1" class="flex flex-col gap-6">
    <PageHeader title="Idiomas" />
    <div class="grid gap-3 md:grid-cols-2">
      <RouterLink v-for="s in states" :key="s.course.id" :to="`/idiomas/${s.course.id}`" class="card group flex flex-col gap-3 !p-5 transition hover:border-teal">
        <span class="flex items-baseline justify-between gap-3"><span class="font-display text-[26px] font-semibold group-hover:text-teal">{{ s.course.name }}</span><span :lang="s.course.voice" class="text-xl text-muted">{{ s.course.native }}</span></span>
        <ProgressBar :pct="Math.round((s.read / s.total) * 100)" />
      </RouterLink>
    </div>
  </div>
</template>
