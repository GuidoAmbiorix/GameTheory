<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useMotion } from '../useMotion'

// Cada novela tiene su lugar: una escena en siluetas que respira sola. Todo es dibujo vectorial, sin archivos que bajar.
const props = defineProps<{ scene: string }>()
const motion = useMotion()
// Los dibujos propios de cada novela los escribimos nosotros: no entra nada de fuera.
const drawings = import.meta.glob<string>('/docs/novela/japones/escena-*.svg', { query: '?raw', import: 'default' })
const art = ref('')
watch(() => props.scene, async (s) => {
  art.value = ''
  const file = await drawings[`/docs/novela/japones/escena-${s}.svg`]?.()
  if (file && s === props.scene) art.value = file.replace('<svg ', '<svg preserveAspectRatio="xMidYMax slice" ')
}, { immediate: true })
interface Sky { top: string; low: string; light: string; fall?: 'up' | 'down' | 'sparks' }
const SKIES: Record<string, Sky> = {
  puerta: { top: '#0b1526', low: '#32506b', light: '#ffd48a', fall: 'up' },
  zorra: { top: '#1a1020', low: '#70402f', light: '#ffc26b', fall: 'sparks' },
  espejo: { top: '#0c0f22', low: '#39406d', light: '#cfe2ff', fall: 'sparks' },
  viajero: { top: '#091a22', low: '#2f5c5c', light: '#ffd48a', fall: 'up' },
  respiracion: { top: '#1d2236', low: '#a9797a', light: '#ffe6c4' },
  gato: { top: '#0a0d24', low: '#3a3a78', light: '#fff0c2', fall: 'up' },
  cosas: { top: '#15171c', low: '#4f5560', light: '#ff8f72', fall: 'sparks' },
  velas: { top: '#100908', low: '#4a1f10', light: '#ffb54d', fall: 'sparks' },
  campana: { top: '#070a1c', low: '#28406f', light: '#dfe9ff', fall: 'down' },
  adios: { top: '#22102c', low: '#c0603c', light: '#ffc86b', fall: 'sparks' },
}
const sky = computed(() => SKIES[props.scene] ?? SKIES.puerta)
// Repartidos sin azar: la escena es la misma cada vez que vuelves.
const flakes = Array.from({ length: 34 }, (_, i) => ({ x: (i * i * 53 + i * 137) % 400, y: (i * i * 29 + i * 71) % 300, r: 0.9 + (i % 4) * 0.55, s: 7 + (i % 6) * 2.2, d: -((i * 1.7) % 16) }))
const stars = Array.from({ length: 40 }, (_, i) => ({ x: (i * i * 61 + i * 113) % 400, y: (i * i * 17 + i * 43) % 150, r: 0.5 + (i % 3) * 0.3 }))
const DARK = '#05070c'
</script>

<template>
  <div v-if="art" class="escena relative" :class="{ still: !motion }" aria-hidden="true"><div class="h-full [&>svg]:block [&>svg]:h-full [&>svg]:w-full" v-html="art" /><div class="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-b from-transparent to-[#0b0a0e]" /></div>
  <svg v-else viewBox="0 0 400 300" class="escena block w-full" :class="{ still: !motion }" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient :id="`sky-${scene}`" x1="0" y1="0" x2="0" y2="1"><stop offset="0" :stop-color="sky.top" /><stop offset="1" :stop-color="sky.low" /></linearGradient>
      <radialGradient :id="`glow-${scene}`"><stop offset="0" :stop-color="sky.light" stop-opacity=".85" /><stop offset=".35" :stop-color="sky.light" stop-opacity=".28" /><stop offset="1" :stop-color="sky.light" stop-opacity="0" /></radialGradient>
      <linearGradient :id="`end-${scene}`" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0a0e" stop-opacity="0" /><stop offset="1" stop-color="#0b0a0e" /></linearGradient>
      <g :id="`fox-${scene}`"><path d="M0 0c-9 0-13-7-11-17 1-6 4-10 7-13l-3-13 8 7 8-7-2 13c4 4 7 9 6 17 8 2 20-2 20-16 0-7 4-13 9-15 3 9 2 22-7 29-8 6-22 15-35 15z" /></g>
      <g :id="`boy-${scene}`"><path d="M-7 0v-18l-3-1 4-18c3-2 9-2 12 0l4 18-3 1V0H1.5v-15h-3V0z" /><path d="M-9-45c0-7 4-11 9-11s10 4 9 11c0 6-4 9-9 9s-9-3-9-9z" /><path d="M-10-46c-1-9 5-14 11-13 6-1 11 5 9 12-4-4-7-5-11-4-3 0-6 2-9 5z" /></g>
      <g :id="`lamp-${scene}`"><circle r="34" :fill="`url(#glow-${scene})`" class="flicker" /><path d="M-7-10h14l2 4v13l-2 4h-14l-2-4v-13z" :fill="sky.light" /><path d="M-8-12h16v3h-16zM-8 9h16v3h-16zM-.8-20h1.6v9h-1.6z" :fill="DARK" /></g>
    </defs>
    <rect width="400" height="300" :fill="`url(#sky-${scene})`" />
    <g v-if="!['espejo', 'cosas', 'velas'].includes(scene)"><circle v-for="(s, i) in stars" :key="i" :cx="s.x" :cy="s.y" :r="s.r" fill="#fff" opacity=".55" /></g>

    <g v-if="['puerta', 'viajero', 'respiracion', 'adios', 'gato', 'campana'].includes(scene)">
      <path d="M0 206l46-38 30 20 52-60 40 42 34-24 48 46 42-34 50 40 58-42v160H0z" :fill="sky.low" opacity=".55" />
      <path d="M0 232l60-26 50 16 66-34 62 34 54-20 108 30v70H0z" :fill="DARK" opacity=".45" />
    </g>

    <template v-if="scene === 'puerta'">
      <circle cx="222" cy="186" r="112" :fill="`url(#glow-${scene})`" class="flicker" />
      <path d="M0 250c80-16 150-10 220-8s130 2 180-6v64H0z" fill="#c9d8e6" opacity=".85" />
      <path d="M188 246V132h68v114z" fill="#2a1712" /><path d="M196 246V140h52v106z" :fill="sky.light" opacity=".9" /><path d="M196 246V140l34 10v92z" fill="#4a2a1e" /><circle cx="224" cy="198" r="2.4" :fill="sky.light" />
      <use :href="`#fox-${scene}`" fill="#f6f1e8" transform="translate(214 131) scale(.72)" />
      <use :href="`#boy-${scene}`" :fill="DARK" transform="translate(132 262) scale(1.05)" />
    </template>
    <template v-else-if="scene === 'zorra'">
      <path d="M0 0h400v34H0zM30 0h16v262H30zM354 0h16v262h-16z" fill="#1d0f0c" /><path d="M0 252h400v48H0z" fill="#150b0a" />
      <use :href="`#lamp-${scene}`" x="100" y="72" /><use :href="`#lamp-${scene}`" x="306" y="86" />
      <circle cx="206" cy="196" r="120" :fill="`url(#glow-${scene})`" opacity=".5" />
      <use :href="`#fox-${scene}`" fill="#f6f1e8" transform="translate(186 256) scale(2.5)" />
      <g :fill="DARK"><path d="M172 169l5 2-5 2zM190 171l5-2-1 4z" /></g>
      <path d="M292 244h40c0 12-8 18-20 18s-20-6-20-18z" fill="#8a2f22" /><path class="steam" d="M306 236c-6-10 6-14 0-26M318 236c-6-10 6-14 0-26" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2.4" stroke-linecap="round" />
    </template>
    <template v-else-if="scene === 'espejo'">
      <path d="M0 252h400v48H0z" fill="#0a0c18" /><circle cx="246" cy="150" r="140" :fill="`url(#glow-${scene})`" class="flicker" opacity=".7" />
      <ellipse cx="246" cy="150" rx="62" ry="98" fill="#7a5a2c" /><ellipse cx="246" cy="150" rx="54" ry="90" fill="#aec6ea" /><ellipse cx="246" cy="150" rx="54" ry="90" :fill="`url(#sky-${scene})`" opacity=".72" />
      <use :href="`#boy-${scene}`" fill="#e9f0ff" opacity=".75" transform="translate(246 224) scale(-1.75 1.75)" /><path d="M214 92c10-16 24-22 38-22" stroke="#fff" stroke-opacity=".5" stroke-width="4" fill="none" stroke-linecap="round" />
      <path d="M206 248l-14 18h108l-14-18z" fill="#4b3517" /><use :href="`#boy-${scene}`" :fill="DARK" transform="translate(134 276) scale(1.75)" />
    </template>
    <template v-else-if="scene === 'viajero'">
      <circle cx="300" cy="74" r="26" :fill="sky.light" opacity=".9" /><circle cx="300" cy="74" r="80" :fill="`url(#glow-${scene})`" opacity=".5" />
      <path d="M0 254c100-14 250-12 400-2v48H0z" fill="#bcd0d6" opacity=".85" />
      <path d="M86 92c76 12 152 12 228 0l4 16c-78 10-158 10-236 0zM104 128h192v12H104zM122 106h18l-4 156h-20zM260 106h18l6 156h-20z" fill="#a8301f" />
      <g :fill="DARK" transform="translate(206 264)"><path d="M-10 0l2-44h20l3 44h-8l-4-26-4 26z" /><path d="M-22-46c0-10 6-14 14-14h16c8 0 13 6 12 16l-4 22h-12l-2-16z" /><circle cx="4" cy="-68" r="10" /><path d="M-16-72h40l-10-4c-2-10-6-13-11-13s-9 4-10 13z" /><path d="M-26-50h16v32h-16c-4 0-6-4-6-8v-16c0-5 2-8 6-8z" fill="#3b2417" /></g>
    </template>
    <template v-else-if="scene === 'respiracion'">
      <circle cx="200" cy="150" r="46" :fill="sky.light" class="breathe" /><circle cx="200" cy="150" r="130" :fill="`url(#glow-${scene})`" class="breathe" />
      <path d="M0 222h400v78H0z" fill="#d9c6b2" /><g fill="none" stroke="#9c7f70" stroke-width="2.2"><path v-for="i in 7" :key="i" :d="`M0 ${222 + i * 10}q50 ${i % 2 ? -7 : 7} 100 0t100 0 100 0 100 0`" /></g>
      <path d="M262 244c4-30 18-42 36-40 20 2 30 22 34 40z" fill="#3b3a44" />
      <use :href="`#fox-${scene}`" fill="#f6f1e8" transform="translate(126 254) scale(1.15)" /><g fill="#1a1722" transform="translate(190 254)"><path d="M-22 0c0-8 10-10 14-12 0-10 2-17 8-17s8 7 8 17c4 2 14 4 14 12z" /><circle cy="-36" r="9" /></g>
    </template>
    <template v-else-if="scene === 'gato'">
      <circle cx="226" cy="116" r="74" :fill="sky.light" /><circle cx="226" cy="116" r="150" :fill="`url(#glow-${scene})`" opacity=".6" />
      <path d="M0 242c60-4 100-22 130-52h196c20 26 44 42 74 48v62H0z" :fill="DARK" /><path d="M122 192h212v8H122z" fill="#151a33" />
      <g :fill="DARK" transform="translate(226 192)"><path d="M-22 0c-4-24 2-40 12-48l-3-20 11 8h8l11-8-3 20c10 9 14 25 9 48z" /><path class="tail" d="M20-4c26 2 34-16 26-38" fill="none" :stroke="DARK" stroke-width="8" stroke-linecap="round" /></g>
      <g :fill="sky.light"><ellipse cx="221" cy="140" rx="2.6" ry="3.4" /><ellipse cx="233" cy="140" rx="2.6" ry="3.4" /></g>
      <use :href="`#boy-${scene}`" :fill="DARK" transform="translate(154 192) scale(.95)" />
    </template>
    <template v-else-if="scene === 'cosas'">
      <circle cx="208" cy="150" r="130" :fill="`url(#glow-${scene})`" class="flicker" opacity=".55" />
      <g fill="#0c0e13"><path d="M0 120h62v40h20v44h34v60H0zM400 90h-54v48h-26v52h-40v72h120z" /><path d="M110 226h46v38h-46zM254 214h34v50h-34z" /><circle cx="92" cy="180" r="20" /><path d="M330 90l14-40 14 40zM20 120l10-46h18l8 46z" /></g>
      <path d="M0 262h400v38H0z" fill="#08090d" /><g class="sway"><path d="M140 168c4-44 34-64 66-64s62 22 68 64c-10-8-22-8-34 0-10-8-22-8-34 0-10-8-22-8-33 0-10-8-22-8-33 0z" fill="#b9321f" /><path d="M205 104l2-10 2 10v128c0 14-18 14-18 1" fill="none" stroke="#2b1510" stroke-width="4.5" stroke-linecap="round" /></g>
      <use :href="`#boy-${scene}`" :fill="DARK" transform="translate(176 268) scale(1.25)" />
    </template>
    <template v-else-if="scene === 'velas'">
      <circle cx="200" cy="190" r="190" :fill="`url(#glow-${scene})`" class="flicker" opacity=".6" />
      <g fill="#2b0f08" opacity=".85"><use :href="`#boy-${scene}`" transform="translate(120 176) scale(1.9)" /><use :href="`#boy-${scene}`" transform="translate(200 176) scale(2)" /><path d="M186 82c-10 30-12 60-8 94h12zM214 82c10 30 12 60 8 94h-12z" /><use :href="`#fox-${scene}`" transform="translate(276 176) scale(1.9)" /></g>
      <path d="M0 250h400v50H0z" fill="#090403" />
      <g v-for="i in 10" :key="i" :transform="`translate(${18 + i * 33} ${262 - (i % 3) * 7})`"><rect x="-5" y="-30" width="10" height="44" rx="2" fill="#e9dcc4" /><circle cy="-40" r="26" :fill="`url(#glow-${scene})`" /><path class="flame" :style="{ animationDelay: `-${i * 0.37}s` }" d="M0-54c6 9 6 18 0 22-6-4-6-13 0-22z" :fill="sky.light" /></g>
    </template>
    <template v-else-if="scene === 'campana'">
      <circle cx="312" cy="62" r="20" :fill="sky.light" /><path d="M60 40h280v16H60zM78 56h16v206H78zM306 56h16v206h-16z" fill="#1a0f14" /><path d="M40 42c50-4 90-16 160-34 70 18 110 30 160 34z" fill="#0b070c" />
      <g class="toll"><path d="M196 56h8v24h-8z" fill="#0b070c" /><path d="M200 76c40 0 50 34 53 70l6 66H141l6-66c3-36 13-70 53-70z" fill="#5d6f78" /><path d="M200 76c-40 0-50 34-53 70l-6 66h22c0-60 6-112 37-136z" fill="#8fa5ab" opacity=".5" /><path d="M145 168h110M142 196h116M150 120h100" stroke="#39474e" stroke-width="3" fill="none" /></g>
      <path d="M0 258h400v42H0z" fill="#c7d3e6" opacity=".8" /><use :href="`#boy-${scene}`" :fill="DARK" transform="translate(120 270) scale(.95)" /><use :href="`#fox-${scene}`" fill="#f6f1e8" transform="translate(270 270) scale(.85)" />
    </template>
    <template v-else>
      <circle cx="208" cy="196" r="120" :fill="`url(#glow-${scene})`" /><g fill="#160a14"><path d="M0 128l56-22 46 24v110H0zM400 120l-52-24-50 26v118h102zM112 168l34-16 30 18v70h-64zM290 166l-32-14-28 16v72h60z" /></g>
      <g :fill="sky.light" class="flicker"><path d="M22 150h22v24H22zM62 150h20v24H62zM350 146h22v24h-22zM314 148h18v22h-18zM130 186h14v16h-14zM252 184h14v16h-14z" /></g>
      <path d="M0 240h400v60H0z" fill="#120810" /><path d="M192 196h28l74 104H122z" fill="#8c5a44" opacity=".8" />
      <use :href="`#lamp-${scene}`" x="112" y="140" /><use :href="`#lamp-${scene}`" x="296" y="138" /><use :href="`#lamp-${scene}`" x="62" y="112" /><use :href="`#lamp-${scene}`" x="352" y="108" />
      <use :href="`#boy-${scene}`" :fill="DARK" transform="translate(208 284) scale(1.3)" />
    </template>

    <g v-if="sky.fall" :class="`fall-${sky.fall}`"><circle v-for="(f, i) in flakes" :key="i" :cx="f.x" :cy="f.y" :r="f.r" :fill="sky.fall === 'sparks' ? sky.light : '#fff'" :style="{ animationDuration: `${f.s}s`, animationDelay: `${f.d}s` }" /></g>
    <rect y="220" width="400" height="81" :fill="`url(#end-${scene})`" />
  </svg>
</template>

<style>
/* Sin aislar: también mueve los dibujos que vienen de docs/novela/<idioma>/escena-NN.svg. */
.escena .fall-up circle { animation: escena-up linear infinite; opacity: .8; }
.escena .fall-down circle { animation: escena-up linear infinite reverse; opacity: .8; }
.escena .fall-sparks circle { animation: escena-spark ease-in-out infinite; }
.escena .flicker { animation: escena-flicker 4.5s ease-in-out infinite; }
.escena .flame { transform-box: fill-box; transform-origin: 50% 100%; animation: escena-flame 1.3s ease-in-out infinite alternate; }
.escena .breathe { transform-box: fill-box; transform-origin: center; animation: escena-breathe 8s ease-in-out infinite; }
.escena .sway, .escena .toll, .escena .tail { transform-box: fill-box; transform-origin: 50% 0; animation: escena-sway 6s ease-in-out infinite alternate; }
.escena .tail { transform-origin: 0 100%; animation-duration: 2.6s; }
.escena .steam { animation: escena-spark 4s ease-in-out infinite; }
.escena.still * { animation: none !important; }
.escena .drift { animation: escena-drift 7s ease-in-out infinite alternate; }
@keyframes escena-drift { from { transform: translateY(5px); } to { transform: translateY(-7px); } }
@keyframes escena-up { from { transform: translateY(90px); } 15% { opacity: .85; } to { transform: translateY(-150px); opacity: 0; } }
@keyframes escena-spark { 0%, 100% { opacity: .05; transform: translateY(6px); } 50% { opacity: .75; transform: translateY(-8px); } }
@keyframes escena-flicker { 0%, 100% { opacity: 1; } 42% { opacity: .78; } 55% { opacity: .95; } 70% { opacity: .84; } }
@keyframes escena-flame { from { transform: scaleY(.88) skewX(-3deg); } to { transform: scaleY(1.08) skewX(4deg); } }
@keyframes escena-breathe { 0%, 100% { transform: scale(.82); } 50% { transform: scale(1.12); } }
@keyframes escena-sway { from { transform: rotate(-2.4deg); } to { transform: rotate(2.4deg); } }
</style>
