<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useMemberStore } from '@/stores/member'
import { useTeamStore } from '@/stores/team'
import { XP } from '@/modules/rpg/rules'
import { teamState, TEAM_MIN, weekOf } from '../team'

const team = useTeamStore()
const member = useMemberStore()
const week = weekOf(new Date())
const rows = computed(() => team.view?.weeks.find((w) => w.week === week)?.rows ?? [])
const state = computed(() => teamState(rows.value))
const mine = computed(() => rows.value.find((r) => r.seat === member.me?.seat))
const busy = ref(false)
onMounted(() => team.refresh(true))
async function promise(n: number) {
  busy.value = true
  await team.promise(n)
  busy.value = false
}
</script>

<template>
  <section class="panel-hl flex flex-col gap-4 p-5" aria-labelledby="mision">
    <div class="flex flex-col gap-1">
      <h2 id="mision" class="text-2xl">Misión de la semana</h2>
      <p>Cada quien promete días de estudio. Si la mesa cumple el 80 %, quien cumplió lo suyo gana {{ XP.win * 4 }} XP. Los días de más no tapan los de otra persona.</p>
    </div>
    <div v-if="team.view" class="flex flex-col gap-2">
      <span>{{ mine ? `Prometiste ${mine.promise}. Puedes subirlo, no bajarlo.` : '¿Cuántos días vas a estudiar esta semana?' }}</span>
      <div class="flex flex-wrap gap-1.5" role="group" aria-label="Días que prometes">
        <button v-for="n in 7" :key="n" type="button" class="btn-ghost !px-3.5 tabular-nums" :class="mine?.promise === n ? '!border-teal !text-teal !opacity-100' : ''" :disabled="busy || n <= (mine?.promise ?? 0)" :aria-pressed="mine?.promise === n" @click="promise(n)">{{ n }}</button>
      </div>
    </div>
    <template v-if="rows.length">
      <ul class="flex flex-col">
        <li v-for="r in rows" :key="r.seat" class="flex items-center justify-between gap-4 border-t border-line py-2">
          <span class="min-w-0 truncate">{{ r.name }}</span>
          <span class="flex flex-none items-center gap-2 tabular-nums"><span class="flex gap-1" aria-hidden="true"><span v-for="n in r.promise" :key="n" class="h-2.5 w-2.5 rounded-full border border-teal" :class="n <= r.days ? 'bg-teal' : ''" /></span>{{ Math.min(r.days, r.promise) }} de {{ r.promise }}</span>
        </li>
      </ul>
      <p role="status">
        <template v-if="rows.length < TEAM_MIN">Falta alguien más: la misión empieza con dos personas.</template>
        <template v-else-if="state.won"><b class="text-teal">Misión cumplida.</b> Entre todos llevan {{ state.done }} días.</template>
        <template v-else>Llevan {{ state.done }} de los {{ state.target }} días que hacen falta.</template>
      </p>
    </template>
    <p v-if="team.error" class="text-muted">{{ team.error }}</p>
  </section>
</template>
