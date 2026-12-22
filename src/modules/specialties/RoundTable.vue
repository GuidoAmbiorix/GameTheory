<script setup lang="ts">
import type { Seat } from './specialties'

defineProps<{ seats: Seat[]; level: number; title: string }>()

// Mesa redonda: un asiento por especialización; el relleno crece desde el centro con lo leído.
const C = 164
const IN = 96
const OUT = 160
const at = (r: number, a: number) => [C + r * Math.cos(a), C + r * Math.sin(a)]
const pt = (r: number, a: number) => at(r, a).map((n) => n.toFixed(1)).join(' ')
function geo(i: number, n: number) {
  const w = (2 * Math.PI) / n
  const a = -Math.PI / 2 + i * w - w / 2 + 0.035
  const b = a + w - 0.07
  const [x, y] = at(129, (a + b) / 2)
  return { a, b, x, y }
}
function wedge(i: number, n: number, r: number) {
  const { a, b } = geo(i, n)
  return `M${pt(r, a)}A${r} ${r} 0 0 1 ${pt(r, b)}L${pt(IN, b)}A${IN} ${IN} 0 0 0 ${pt(IN, a)}Z`
}
const pct = (s: Seat) => Math.round(s.share * 100)
</script>

<template>
  <svg viewBox="0 0 328 328" class="w-full" role="group" aria-label="Las nueve especializaciones">
    <RouterLink v-for="(s, i) in seats" :key="s.id" v-slot="{ href, navigate }" :to="`/especializacion/${s.id}`" custom>
      <a :href="href" class="seat" :class="{ empty: !s.total }" :aria-label="s.total ? `${s.name}: ${pct(s)} % leído` : `${s.name}: próximamente`" @click="navigate">
        <path class="base" :d="wedge(i, seats.length, OUT)" />
        <path v-if="s.share" class="fill" :d="wedge(i, seats.length, IN + (OUT - IN) * s.share)" />
        <svg :x="geo(i, seats.length).x - 12" :y="geo(i, seats.length).y - 20" width="24" height="24" viewBox="0 0 24 24"><path class="icon" :d="s.icon" /></svg>
        <text :x="geo(i, seats.length).x" :y="geo(i, seats.length).y + 15">{{ s.name }}</text>
      </a>
    </RouterLink>
    <RouterLink v-slot="{ href, navigate }" to="/personaje" custom>
      <a :href="href" class="hub" :aria-label="`Tu personaje: nivel ${level}, ${title}`" @click="navigate">
        <circle cx="164" cy="164" r="85" /><circle cx="164" cy="164" r="79" class="thin" />
        <text x="164" y="170" class="num">{{ level }}</text>
        <text x="164" y="194">{{ title }}</text>
      </a>
    </RouterLink>
  </svg>
</template>

<style scoped>
.base { fill: rgb(var(--gt-surface)); stroke: rgb(var(--gt-teal) / 0.45); transition: fill 0.2s; }
.fill { fill: rgb(var(--gt-ox)); pointer-events: none; }
.icon { fill: none; stroke: #f0d6a8; stroke-width: 1.5; stroke-linejoin: round; stroke-linecap: round; }
text { text-anchor: middle; font-size: 11.5px; fill: rgb(var(--gt-ink)); }
.empty .base { fill: rgb(var(--gt-surface) / 0.5); stroke: rgb(var(--gt-line)); }
.empty .icon { stroke: rgb(var(--gt-muted) / 0.8); }
.empty text { fill: rgb(var(--gt-muted)); }
.seat:hover .base { fill: rgb(var(--gt-teal-soft)); }
a { outline: none; }
.seat:focus-visible .base, .hub:focus-visible circle:first-child { stroke: rgb(var(--gt-ink)); stroke-width: 2.5; }
.hub circle { fill: rgb(var(--gt-surface)); stroke: rgb(var(--gt-teal)); transition: fill 0.2s; }
.hub .thin { fill: none; stroke-width: 0.7; stroke-opacity: 0.5; }
.hub:hover circle:first-child { fill: rgb(var(--gt-teal-soft)); }
.hub text { font-size: 14px; fill: rgb(var(--gt-muted)); }
.hub .num { font: 600 48px 'Bodoni Moda', serif; font-variation-settings: 'opsz' 6; fill: rgb(var(--gt-ink)); }
@media (prefers-reduced-motion: no-preference) {
  .fill { animation: rise 0.7s ease-out both; transform-origin: 164px 164px; }
  @keyframes rise { from { transform: scale(0.6); opacity: 0; } }
}
</style>
