<script setup lang="ts">
import { computed } from 'vue'

// Esquema médico simplificado: líneas y números, con la leyenda al lado.
const props = defineProps<{ view: 'externa' | 'interna'; labels: string[] }>()

/** Punto señalado y lugar del número, en el orden de la leyenda. */
const MARKS: Record<'externa' | 'interna', [number, number, number, number][]> = {
  externa: [
    [120, 34, 206, 26],
    [120, 72, 34, 58],
    [120, 88, 206, 82],
    [120, 101, 34, 106],
    [98, 150, 34, 158],
    [120, 128, 206, 128],
    [120, 164, 206, 168],
    [78, 190, 34, 212],
    [120, 232, 206, 228],
  ],
  interna: [
    [120, 78, 206, 84],
    [120, 50, 206, 40],
    [66, 160, 30, 176],
    [146, 140, 210, 142],
    [120, 118, 34, 100],
    [120, 166, 210, 190],
  ],
}
const marks = computed(() => MARKS[props.view].slice(0, props.labels.length))
const title = computed(() => (props.view === 'externa' ? 'Esquema de la anatomía externa' : 'Esquema de la anatomía interna del clítoris'))
</script>

<template>
  <div class="grid items-center gap-4 sm:[grid-template-columns:minmax(170px,240px)_1fr]">
    <svg viewBox="0 0 240 260" class="mx-auto w-full max-w-[240px]" role="img" :aria-label="title">
      <g v-if="view === 'externa'" class="line">
        <path d="M58 22Q120 4 182 22" />
        <path d="M120 58C74 70 62 128 78 182C88 212 106 218 120 218C134 218 152 212 162 182C178 128 166 70 120 58Z" />
        <path d="M120 80C96 92 90 140 104 178C110 192 116 196 120 196C124 196 130 192 136 178C150 140 144 92 120 80Z" />
        <path d="M108 88Q120 72 132 88" />
        <circle cx="120" cy="90" r="4.500" class="solid" />
        <circle cx="120" cy="128" r="2.500" />
        <ellipse cx="120" cy="164" rx="9" ry="16" />
        <circle cx="120" cy="246" r="4" />
      </g>
      <g v-else class="line">
        <path d="M112 72C108 52 112 40 120 36C128 40 132 52 128 72" />
        <circle cx="120" cy="78" r="8" class="solid" />
        <path d="M113 60C88 84 66 128 58 206" />
        <path d="M127 60C152 84 174 128 182 206" />
        <path d="M112 92C88 112 82 158 102 192C112 176 110 124 112 92Z" class="soft" />
        <path d="M128 92C152 112 158 158 138 192C128 176 130 124 128 92Z" class="soft" />
        <circle cx="120" cy="118" r="3" />
        <ellipse cx="120" cy="162" rx="9" ry="20" />
      </g>
      <g v-for="(m, i) in marks" :key="i">
        <line :x1="m[0]" :y1="m[1]" :x2="m[2]" :y2="m[3]" class="lead" />
        <circle :cx="m[2]" :cy="m[3]" r="10" class="tag" />
        <text :x="m[2]" :y="m[3] + 4">{{ i + 1 }}</text>
      </g>
    </svg>
    <ol class="m-0 flex list-none flex-col gap-1.5 p-0 text-[14px]">
      <li v-for="(l, i) in labels" :key="i"><b class="text-teal">{{ i + 1 }}.</b> {{ l }}</li>
    </ol>
  </div>
</template>

<style scoped>
.line { fill: none; stroke: rgb(var(--gt-ink)); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.solid { fill: rgb(var(--gt-teal)); stroke: none; }
.soft { fill: rgb(var(--gt-teal-soft)); }
.lead { stroke: rgb(var(--gt-muted)); stroke-width: 0.8; stroke-dasharray: 2 2; }
.tag { fill: rgb(var(--gt-teal)); }
text { fill: rgb(var(--gt-bg)); font-size: 11px; font-weight: 700; text-anchor: middle; }
</style>
