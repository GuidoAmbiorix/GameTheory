<script setup lang="ts">
import { onMounted, ref } from 'vue'

// La letra espera como una sombra; al repasarla con el dedo se enciende. Se da por buena al cubrir casi todo su dibujo.
const props = defineProps<{ letter: string; lang: string }>()
const emit = defineEmits<{ (e: 'done'): void }>()
const pad = ref<HTMLCanvasElement>()
const lit = ref(false)
const SIZE = 480
/** Las palabras de varios signos caben encogiendo la letra y el pincel. */
const FIT = 1 / Math.max(1, [...props.letter].length * 0.85)
const INK = 54 * Math.max(0.5, FIT)
const ENOUGH = 0.72
let last: [number, number] | null = null
let shape: Uint8ClampedArray | undefined
let ink: CanvasRenderingContext2D | null | undefined

const layer = () => Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE }).getContext('2d', { willReadFrequently: true })
function glyph(g: CanvasRenderingContext2D, color: string) {
  g.fillStyle = color
  g.font = `600 ${SIZE * 0.78 * FIT}px "Noto Sans JP","Yu Gothic","Hiragino Sans",Meiryo,sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(props.letter, SIZE / 2, SIZE / 2)
}
function draw() {
  const g = pad.value?.getContext('2d')
  if (!g) return
  g.clearRect(0, 0, SIZE, SIZE)
  glyph(g, lit.value ? '#ff4a3a' : 'rgba(255,255,255,.17)')
  if (!lit.value && ink) g.drawImage(ink.canvas, 0, 0)
}
/** Parte de la letra ya cubierta por el trazo. */
function covered() {
  if (!shape || !ink) return 0
  const mine = ink.getImageData(0, 0, SIZE, SIZE).data
  let all = 0
  let hit = 0
  for (let i = 3; i < shape.length; i += 16) if (shape[i] > 128) { all++; if (mine[i] > 60) hit++ }
  return all ? hit / all : 0
}
const at = (e: PointerEvent): [number, number] => {
  const b = pad.value!.getBoundingClientRect()
  return [((e.clientX - b.left) / b.width) * SIZE, ((e.clientY - b.top) / b.height) * SIZE]
}
function down(e: PointerEvent) {
  if (lit.value) return
  pad.value!.setPointerCapture(e.pointerId)
  last = at(e)
  move(e)
}
function move(e: PointerEvent) {
  if (!last || !ink) return
  const p = at(e)
  Object.assign(ink, { strokeStyle: '#d8382b', lineWidth: INK, lineCap: 'round' })
  ink.beginPath()
  ink.moveTo(...last)
  ink.lineTo(...p)
  ink.stroke()
  last = p
  draw()
}
function up() {
  last = null
  if (covered() >= ENOUGH) finish()
}
function finish() {
  if (lit.value) return
  lit.value = true
  draw()
  emit('done')
}
onMounted(() => {
  const g = layer()
  if (g) {
    glyph(g, '#fff')
    shape = g.getImageData(0, 0, SIZE, SIZE).data
  }
  ink = layer()
  draw()
})
</script>

<template>
  <div class="flex flex-col items-center gap-2">
    <canvas ref="pad" :width="SIZE" :height="SIZE" class="aspect-square w-[min(270px,74vw)] touch-none" :class="lit ? 'lit' : 'cursor-crosshair'" role="img" :aria-label="lit ? `${letter}, encendida` : `Repasa con el dedo la letra ${letter}`" :lang="lang" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" />
    <button v-if="!lit" type="button" class="min-h-9 text-[14.5px] text-[#b9b0a3] underline underline-offset-4" @click="finish">No puedo trazarla</button>
  </div>
</template>

<style scoped>
.lit { filter: drop-shadow(0 0 18px rgb(255 74 58 / 0.8)); animation: ignite 0.7s ease-out; }
@keyframes ignite { from { transform: scale(1.18); filter: drop-shadow(0 0 60px rgb(255 74 58)); } }
@media (prefers-reduced-motion: reduce) { .lit { animation: none; } }
</style>
