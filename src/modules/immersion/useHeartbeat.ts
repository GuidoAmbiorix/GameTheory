import { onBeforeUnmount } from 'vue'

/** Latido grave generado en el navegador; se acelera con la tensión (0 a 1). En Android también vibra. */
export function useHeartbeat(tension: () => number) {
  let ctx: AudioContext | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  function thump(at: number, gain: number) {
    if (!ctx) return
    const osc = ctx.createOscillator()
    const vol = ctx.createGain()
    osc.frequency.setValueAtTime(72, at)
    osc.frequency.exponentialRampToValueAtTime(38, at + 0.13)
    vol.gain.setValueAtTime(0.0001, at)
    vol.gain.exponentialRampToValueAtTime(gain, at + 0.015)
    vol.gain.exponentialRampToValueAtTime(0.0001, at + 0.2)
    osc.connect(vol).connect(ctx.destination)
    osc.start(at)
    osc.stop(at + 0.22)
  }
  function beat() {
    if (!ctx) return
    const t = tension()
    thump(ctx.currentTime, 0.5 + 0.3 * t)
    thump(ctx.currentTime + 0.17, 0.3 + 0.2 * t)
    navigator.vibrate?.([18, 140, 12])
    timer = setTimeout(beat, 60_000 / (58 + 57 * t))
  }
  function start() {
    if (ctx) return
    ctx = new AudioContext()
    beat()
  }
  function stop() {
    clearTimeout(timer)
    void ctx?.close()
    ctx = undefined
    navigator.vibrate?.(0)
  }
  onBeforeUnmount(stop)
  return { start, stop }
}
