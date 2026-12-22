<script setup lang="ts">
import { computed, defineAsyncComponent, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { db } from '@/db/database'
import { useLive } from '@/modules/shared/composables/useLive'
import { XP } from '@/modules/rpg/rules'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import { gymById } from '../registry'
import { gymRows, recordGym, type GymResult } from '../records'

const route = useRoute()
const id = computed(() => String(route.params.id))
const entry = computed(() => gymById(id.value))
const level = ref(1)
const Game = shallowRef()
watch(id, () => {
  level.value = 1
  Game.value = entry.value && defineAsyncComponent(entry.value.load)
}, { immediate: true })

const rows = useLive(async () => (entry.value ? gymRows(entry.value.id) : []), [], () => id.value)
const recent = computed(() => rows.value.filter((r) => r.score !== undefined).slice(-6).reverse())
const concepts = useLive(async () => (await db.concepts.bulkGet(entry.value?.concepts ?? [])).filter((c) => !!c), [], () => id.value)
/** Ejercicios de un solo nivel puntúan como dificultad 2. */
const difficulty = computed(() => (entry.value?.levels ? level.value : 2))

function finished(r: GymResult) {
  if (entry.value) recordGym(entry.value.id, difficulty.value, r)
}
const date = (iso: string) => new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
</script>

<template>
  <div v-if="entry" class="flex flex-col gap-6">
    <PageHeader :eyebrow="`gimnasio · ${entry.pace}`" :title="entry.name" :lede="entry.trains">
      <RouterLink to="/juegos" class="font-mono text-[12px] text-muted hover:text-teal">← sala de juegos</RouterLink>
    </PageHeader>
    <div v-if="entry.levels" class="flex flex-wrap gap-2" role="group" aria-label="Nivel">
      <button v-for="(n, k) in entry.levels" :key="n" class="btn-ghost !py-1.5 text-[14px]" :class="level === k + 1 ? '!border-teal !bg-teal-soft !text-teal' : ''" :aria-pressed="level === k + 1" @click="level = k + 1">{{ k + 1 }} · {{ n }}</button>
    </div>
    <div class="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
      <component :is="Game" :key="`${id}-${level}`" :level="level" @finished="finished" />
      <aside class="flex flex-col gap-4">
        <div class="card flex flex-col gap-2">
          <span class="eyebrow">// qué esperar</span>
          <p class="text-[14.5px] text-muted">{{ entry.evidence }}</p>
          <RouterLink to="/juegos/ciencia" class="font-mono text-[12px] text-teal hover:underline">ver las investigaciones →</RouterLink>
          <span v-if="entry.pace !== 'medir'" class="font-mono text-[12px] text-muted">Lograrlo: +{{ XP.win * difficulty }} XP</span>
          <div v-if="concepts.length" class="flex flex-wrap gap-1.5">
            <RouterLink v-for="c in concepts" :key="c!.slug" :to="`/concepto/${c!.slug}`" class="pill border border-teal/40 bg-teal-soft text-teal hover:underline">{{ c!.term }}</RouterLink>
          </div>
        </div>
        <div v-if="recent.length" class="card flex flex-col gap-2">
          <span class="eyebrow">// tus últimas veces</span>
          <ul class="flex flex-col gap-1 font-mono text-[12.5px]">
            <li v-for="r in recent" :key="r.id" class="flex justify-between gap-2">
              <span class="text-muted">{{ date(r.at) }}<template v-if="entry.levels"> · N{{ r.difficulty }}</template></span>
              <span :class="r.result === 'win' ? 'text-teal' : ''">{{ entry.score(r.score!) }}</span>
            </li>
          </ul>
        </div>
      </aside>
    </div>
  </div>
  <p v-else class="text-muted">Ese ejercicio no existe. <RouterLink to="/juegos" class="text-teal">Volver a la sala</RouterLink></p>
</template>
