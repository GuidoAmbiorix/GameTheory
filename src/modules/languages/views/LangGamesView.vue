<script setup lang="ts">
import { computed, ref, watch, type Component } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import { recordMatch } from '@/modules/games/records'
import VoiceNote from '../components/VoiceNote.vue'
import { gameOf, lessonsDone } from '../courses'
import { lessonsOf } from '../course'
import { lessonCards, type Card } from '../srs'
import { GAMES, MIN_CARDS, type LangGame } from '../games/logic'
import BetGame from '../games/BetGame.vue'
import BluffGame from '../games/BluffGame.vue'
import SecretGame from '../games/SecretGame.vue'
import MarketGame from '../games/MarketGame.vue'
import { useCourse } from '../useCourse'

const BOARDS: Record<LangGame, Component> = { apuesta: BetGame, farol: BluffGame, secreto: SecretGame, mercado: MarketGame }
const route = useRoute()
const { id, course, missing } = useCourse()
const game = computed(() => GAMES.find((g) => g.id === route.params.game))
const pool = ref<Card[]>([])
const borrowed = ref(false)
const round = ref(0)
const stars = ref<number | null>(null)

// Se juega con lo que ya viste. Al principio, con las primeras lecciones: jugar también enseña.
watch(course, async (c) => {
  if (!c) return
  const done = await lessonsDone(c.id)
  const of = (ls: ReturnType<typeof lessonsOf>) => [...new Map(ls.flatMap((l) => lessonCards(c.id, l)).map((x) => [x.id, x])).values()]
  const mine = of(lessonsOf(c).filter((l) => done.has(l.id)))
  borrowed.value = mine.length < MIN_CARDS
  pool.value = borrowed.value ? of(lessonsOf(c).slice(0, 2)) : mine
}, { immediate: true })
watch(() => route.params.game, () => (stars.value = null))

async function end(n: number) {
  stars.value = n
  await recordMatch(gameOf(id.value), n ? 'win' : 'loss', Math.max(1, n), Math.max(1, n), game.value!.id)
}
function again() {
  stars.value = null
  round.value++
}
</script>

<template>
  <div v-if="course" class="flex flex-col gap-7">
    <template v-if="game">
      <PageHeader :title="game.name" :lede="game.text"><RouterLink :to="`/idiomas/${id}/juegos`" class="text-[15px] text-teal underline underline-offset-4">Todos los juegos</RouterLink></PageHeader>
      <VoiceNote :course="course" />
      <p v-if="borrowed && (game.id === 'apuesta' || game.id === 'farol')" class="text-muted">Como empiezas, juegas con las palabras de las dos primeras lecciones.</p>
      <component :is="BOARDS[game.id]" v-if="pool.length" :key="`${game.id}-${round}`" :course="course" :pool="pool" @end="end" />
      <section v-if="stars !== null" class="panel-hl flex flex-col items-start gap-3 p-6" role="status">
        <h2 class="text-2xl">{{ ['Esta vez no', 'Una estrella', 'Dos estrellas', 'Tres estrellas'][stars] }}</h2>
        <p>{{ game.theory }}</p>
        <button type="button" class="btn-primary" @click="again">Otra partida</button>
      </section>
    </template>
    <template v-else>
      <PageHeader title="Juegos" lede="Cada partida te obliga a entender o a decidir, y usa una idea de teoría de juegos."><RouterLink :to="`/idiomas/${id}`" class="text-[15px] text-teal underline underline-offset-4">Volver a {{ course.name }}</RouterLink></PageHeader>
      <div class="grid gap-3 md:grid-cols-2">
        <RouterLink v-for="g in GAMES" :key="g.id" :to="`/idiomas/${id}/juegos/${g.id}`" class="card group flex flex-col gap-2 !p-5 hover:border-teal">
          <span class="font-display text-[23px] font-semibold group-hover:text-teal">{{ g.name }}</span><span>{{ g.text }}</span><span class="text-[15px] text-muted">{{ g.theory }}</span>
        </RouterLink>
      </div>
    </template>
  </div>
  <p v-else class="text-muted">{{ missing ? 'Ese idioma no está disponible.' : 'Abriendo…' }}</p>
</template>
