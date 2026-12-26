<script setup lang="ts">
import { computed } from 'vue'
import type { Phrase, Place } from '../course'
import { useRoman } from '../useCourse'

const props = defineProps<{ line: Phrase & { who: string }; place: Place; lang: string; other?: string; active?: boolean; open?: boolean; cat?: boolean }>()
defineEmits<{ (e: 'tap'): void }>()

// Viñeta propia, dibujada con formas simples: el lugar al fondo y quien habla delante.
const roman = useRoman()
const me = computed(() => props.line.who === 'Tú')
const HAIR: Record<string, string> = {
  'Tú': 'M-25 4C-32-34 32-34 25 4C20-8 12-13 0-13C-12-13-20-8-25 4Z',
  Hana: 'M-26 30C-34-40 34-40 26 30L17 30C22 6 18-8 0-10C-18-8-22 6-17 30Z',
  Ken: 'M-25 0L-29-14L-17-15L-15-29L-3-20L7-32L12-18L27-20L24 0C14-12-14-12-25 0Z',
}
const OTHERS = [
  'M-25 2C-28-32 28-32 25 2C18-14-18-14-25 2ZM-8-30A9 9 0 1 1 8-30A9 9 0 1 1-8-30Z',
  'M-26-6L-22-24L22-24L26-6ZM-31-6L31-6L31-1L-31-1Z',
  'M-25 6C-30-30 30-30 25 6C24-6 12-16-6-15C-14-14-22-6-25 6Z',
]
const hair = (who: string) => HAIR[who] ?? OTHERS[[...who].reduce((n, c) => n + c.charCodeAt(0), 0) % OTHERS.length]
const cast = computed(() => [
  { who: props.other || 'Hana', x: 92, on: !me.value },
  ...(props.other || me.value ? [{ who: 'Tú', x: 228, on: me.value }] : []),
])
</script>

<template>
  <button type="button" class="panel" :class="{ active }" :aria-expanded="open" @click="$emit('tap')">
    <span class="balloon" :class="line.who ? (me ? 'right' : 'left') : 'caption'">
      <span v-if="line.who" class="who">{{ line.who }}</span>
      <span class="text" :lang="lang">{{ line.t }}</span>
      <span v-if="roman && line.r" class="roman">{{ line.r }}</span>
      <span v-if="open" class="es">{{ line.es }}</span>
    </span>
    <svg viewBox="0 0 320 130" aria-hidden="true" preserveAspectRatio="xMidYMax slice">
      <g class="back">
        <template v-if="place === 'calle'"><path d="M0 22H54V104H0ZM62 44H112V104H62ZM206 34H256V104H206ZM264 12H320V104H264Z" /><path class="line" d="M10 36H22M32 36H44M10 54H22M32 54H44M72 58H100M216 50H244M276 28H306M276 48H306M150 104L140 130M170 104L180 130" /></template>
        <template v-else-if="place === 'tren'"><path d="M0 20H320V100H0Z" /><path class="hole" d="M18 34H96V76H18ZM120 34H198V76H120ZM222 34H300V76H222Z" /><path class="line" d="M0 12H320M60 12V26M160 12V26M260 12V26" /></template>
        <template v-else-if="place === 'estacion'"><path d="M0 8H320V26H0ZM30 26H40V104H30ZM280 26H290V104H280Z" /><path class="hole" d="M112 38H208V66H112Z" /><path class="line" d="M124 52H184M176 45L186 52L176 59M0 104H320" /></template>
        <template v-else-if="place === 'aeropuerto'"><path d="M0 14H320V84H0Z" /><path class="hole" d="M10 22H102V76H10ZM112 22H208V76H112ZM218 22H310V76H218Z" /><path d="M128 56L190 46C200 44 200 52 190 54L170 58L152 72L146 72L156 60L138 62Z" /></template>
        <template v-else-if="place === 'restaurante' || place === 'cafe'"><path d="M0 86H320V104H0ZM40 0H46V20H40ZM30 20H56L62 34H24ZM270 0H276V20H270ZM260 20H286L292 34H254Z" /><path class="line" d="M112 14H208V50H112ZM124 26H172M124 38H190M146 86V78H172V86M150 74C148 68 154 68 152 62M164 74C162 68 168 68 166 62" /></template>
        <template v-else-if="place === 'tienda'"><path d="M0 30H320V36H0ZM0 64H320V70H0ZM0 98H320V104H0Z" /><path class="line" d="M14 30V14H28V30M36 30V10H46V30M136 30V16H156V30M166 30V8H176V30M286 30V12H302V30M12 64V46H34V64M140 64V44H152V64M160 64V48H184V64M284 64V44H306V64" /></template>
        <template v-else-if="place === 'hotel'"><path d="M0 82H320V104H0ZM130 10H190V54H130Z" /><path class="hole" d="M138 18H182V46H138Z" /><path class="line" d="M144 40L156 28L164 36L172 26L180 40M20 14H100M20 14V50M36 14V44M52 14V50M68 14V44M84 14V50" /></template>
        <template v-else-if="place === 'clinica'"><path d="M0 84H320V104H0Z" /><path class="line" d="M130 12H190V62H130Z" /><path d="M154 20H166V31H177V43H166V54H154V43H143V31H154Z" /></template>
        <template v-else-if="place === 'escuela'"><path d="M50 8H270V72H50Z" /><path class="chalk" d="M74 28H130M74 42H156M74 56H110M200 26L220 56H180Z" /><path class="line" d="M0 104H320" /></template>
        <template v-else><path d="M0 100H320V104H0ZM22 60H78V100H22Z" /><path class="line" d="M122 12H198V62H122ZM160 12V62M122 37H198M250 100V60M236 60H264L258 38H242Z" /></template>
      </g>
      <g v-for="c in cast" :key="c.who" :transform="`translate(${c.x} 76)`" class="person" :class="{ off: !c.on && line.who }">
        <path class="skin" d="M-7 18H7V36H-7Z" />
        <path class="body" d="M-38 58C-38 34-20 28-8 29Q0 38 8 29C20 28 38 34 38 58Z" />
        <path class="skin" d="M-22-2C-22-32 22-32 22-2C22 16 10 26 0 26C-10 26-22 16-22-2Z" />
        <path class="hair" :d="hair(c.who)" />
        <circle cx="-8" cy="3" r="2.6" /><circle cx="8" cy="3" r="2.6" />
        <path v-if="c.on && line.who" class="mouth" d="M-5 12C-4 20 4 20 5 12Z" /><path v-else class="line" d="M-4 14C-2 16 2 16 4 14" />
      </g>
      <g v-if="cat" transform="translate(166 108)" class="person">
        <path class="skin" d="M-15 0L-13-16L-5-9H5L13-16L15 0C18 14 14 24 0 24C-14 24-18 14-15 0Z" />
        <circle cx="-6" cy="1" r="2" /><circle cx="6" cy="1" r="2" /><path class="line" d="M-3 7L0 9L3 7M-20 4L-11 6M20 4L11 6" />
      </g>
    </svg>
  </button>
</template>

<style scoped>
.panel { position: relative; display: flex; flex-direction: column; width: 100%; overflow: hidden; text-align: left; background: rgb(var(--gt-paper)); color: rgb(var(--gt-paper-ink)); border: 3px solid rgb(var(--gt-paper-ink)); outline: 1px solid rgb(var(--gt-line)); border-radius: 2px; }
.panel.active { outline: 3px solid rgb(var(--gt-teal)); }
.balloon { position: relative; z-index: 1; display: flex; flex-direction: column; margin: 12px 12px 0; padding: 10px 16px 12px; background: #fffdf8; border: 2.5px solid currentColor; border-radius: 22px; }
.balloon.left { margin-right: 32px; }
.balloon.right { margin-left: 32px; }
.balloon.caption { border-radius: 0; }
.balloon.left::after, .balloon.right::after { content: ''; position: absolute; bottom: -10px; width: 16px; height: 16px; background: inherit; border: solid currentColor; border-width: 0 2.5px 2.5px 0; transform: rotate(45deg); }
.balloon.left::after { left: 26%; }
.balloon.right::after { right: 26%; }
.who { font-size: 13px; color: rgb(var(--gt-paper-muted)); }
.text { font-size: clamp(19px, 5vw, 23px); line-height: 1.5; font-weight: 600; }
.roman { font-size: 14.5px; color: rgb(var(--gt-paper-muted)); }
.es { margin-top: 4px; padding-top: 4px; border-top: 1px solid rgb(var(--gt-paper-ink) / 0.2); font-size: 15.5px; }
svg { display: block; width: 100%; height: 136px; margin-top: auto; }
.back { fill: rgb(var(--gt-paper-ink) / 0.13); }
.hole { fill: rgb(var(--gt-paper)); }
.line { fill: none; stroke: rgb(var(--gt-paper-ink)); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.back .line { stroke-opacity: 0.35; }
.chalk { fill: none; stroke: #fffdf8; stroke-width: 3; stroke-linecap: round; }
.skin, .body { stroke: rgb(var(--gt-paper-ink)); stroke-width: 2.4; stroke-linejoin: round; }
.skin { fill: #fffdf8; }
.body { fill: #cfc3ae; }
.hair, circle { fill: rgb(var(--gt-paper-ink)); }
.mouth { fill: rgb(var(--gt-ox)); }
.off { opacity: 0.5; }
</style>
