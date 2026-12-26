<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useMemberStore } from '@/stores/member'
import SeatRing from '../components/SeatRing.vue'
import TeamMission from '../components/TeamMission.vue'
import { SEAT_COUNT } from '../types'

const member = useMemberStore()
const picked = ref<number>()
const shown = computed(() => member.seats.find((s) => s.seat === picked.value))
const free = computed(() => SEAT_COUNT - member.seats.length)
onMounted(() => member.check())
</script>

<template>
  <div v-if="member.me" class="flex flex-col gap-6">
    <header class="flex flex-col gap-2">
      <h1 class="text-[clamp(30px,5vw,46px)]">La mesa</h1>
      <p class="lede">Estás en la silla {{ member.me.seat }}<template v-if="member.seats.length">. {{ free === 0 ? 'La mesa está completa' : free === 1 ? 'Queda una silla libre' : `Quedan ${free} sillas libres` }}</template>.</p>
    </header>
    <SeatRing :seats="member.seats.length ? member.seats : [member.me]" :picked="picked" :mine="member.me.seat" @pick="picked = $event" />
    <p class="min-h-[28px] text-center text-[17px]" role="status">
      <template v-if="picked">Silla {{ picked }}: {{ shown ? shown.name : 'libre' }}{{ picked === member.me.seat ? ', eres tú' : '' }}.</template>
    </p>
    <TeamMission />
    <div class="flex flex-wrap justify-center gap-2">
      <RouterLink to="/partida" class="btn-ghost">Mi silla</RouterLink>
      <RouterLink to="/admin" class="btn-ghost">Administrar la mesa</RouterLink>
    </div>
  </div>
</template>
