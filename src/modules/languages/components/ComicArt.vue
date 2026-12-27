<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useMotion } from '../useMotion'

const props = defineProps<{ video?: string; still?: string; loop?: boolean; scene: string; crop?: { x: number; y: number; zoom: number } }>()
const box = ref<HTMLElement>()
const film = ref<HTMLVideoElement>()
const near = ref(false)
const visible = ref(false)
const motion = useMotion()
let seen: IntersectionObserver | undefined
let load: IntersectionObserver | undefined

// La animación se carga un poco antes, pero empieza cuando el dibujo ya se ve casi entero:
// así nadie se pierde un golpe de una sola toma.
function observe() {
  seen?.disconnect()
  load?.disconnect()
  near.value = false
  if (!props.video || !motion.value || typeof IntersectionObserver === 'undefined') return
  load = new IntersectionObserver(([e]) => { if (e.isIntersecting) near.value = true }, { rootMargin: '400px 0px' })
  seen = new IntersectionObserver(([e]) => {
    // En pantallas bajas el dibujo no cabe: basta con que llene la pantalla.
    const inView = e.intersectionRatio >= 0.6 || (!!e.rootBounds && e.intersectionRect.height >= e.rootBounds.height * 0.6)
    visible.value = inView || (visible.value && e.intersectionRatio >= 0.2)
    // Una toma única se queda en su último cuadro; al salir de la vista queda lista para verse otra vez.
    if (!e.isIntersecting && film.value?.ended) film.value.currentTime = 0
  }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) })
  load.observe(box.value!)
  seen.observe(box.value!)
}
watch([visible, film], ([on, video]) => {
  if (on) video?.play().catch(() => undefined)
  else video?.pause()
})
onMounted(observe)
watch(motion, observe)
onBeforeUnmount(() => { seen?.disconnect(); load?.disconnect() })
</script>

<template>
  <div ref="box" class="relative overflow-hidden" :class="crop && still ? 'aspect-[4/3]' : ''">
    <!-- La imagen fija de una toma única es su final: se espera en el primer cuadro para no contarlo antes. -->
    <video v-if="near" ref="film" class="block w-full" :class="crop ? 'h-full object-cover' : 'aspect-[2/3]'" :style="crop && { transform: `scale(${crop.zoom})`, transformOrigin: `${crop.x}% ${crop.y}%`, objectPosition: `${crop.x}% ${crop.y}%` }" :src="loop ? video : `${video}#t=0.001`" :poster="loop ? still : undefined" :aria-label="scene" :loop="loop" muted playsinline preload="auto" />
    <img v-else-if="still" class="block w-full" :class="crop ? 'h-full object-cover' : 'aspect-[2/3]'" :style="crop && { transform: `scale(${crop.zoom})`, transformOrigin: `${crop.x}% ${crop.y}%`, objectPosition: `${crop.x}% ${crop.y}%` }" :src="still" :alt="scene" loading="lazy" />
    <p v-else class="flex min-h-[260px] items-end bg-[#0d1420] p-5 pb-14 text-[15px] italic text-[#9fb0c8]">{{ scene }}</p>
  </div>
</template>
