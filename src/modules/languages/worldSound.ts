// El sonido del mundo se fabrica en el momento: viento, y a veces una campana lejana. Ningún archivo que bajar.
let ctx: AudioContext | undefined
let bell: ReturnType<typeof setTimeout> | undefined
const NOTES = [392, 440, 523.25, 587.33, 698.46]

function ring(c: AudioContext, out: AudioNode) {
  const base = NOTES[Math.floor(Math.random() * NOTES.length)]
  for (const [k, loud] of [[1, 0.05], [2.01, 0.02], [2.9, 0.012]]) {
    const o = c.createOscillator()
    const g = c.createGain()
    o.frequency.value = base * k
    g.gain.setValueAtTime(0, c.currentTime)
    g.gain.linearRampToValueAtTime(loud, c.currentTime + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 5 / k)
    o.connect(g).connect(out)
    o.start()
    o.stop(c.currentTime + 5)
  }
}
export function startWorld() {
  if (ctx || typeof AudioContext === 'undefined') return
  const c = (ctx = new AudioContext())
  const all = c.createGain()
  all.gain.setValueAtTime(0, c.currentTime)
  all.gain.linearRampToValueAtTime(1, c.currentTime + 3)
  all.connect(c.destination)
  const noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const wind = Object.assign(c.createBufferSource(), { buffer: noise, loop: true })
  const filter = Object.assign(c.createBiquadFilter(), { type: 'lowpass' as const })
  filter.frequency.value = 420
  const soft = c.createGain()
  soft.gain.value = 0.045
  // Las ráfagas suben y bajan al paso de una respiración tranquila.
  const gust = c.createOscillator()
  const depth = c.createGain()
  gust.frequency.value = 1 / 11
  depth.gain.value = 190
  gust.connect(depth).connect(filter.frequency)
  wind.connect(filter).connect(soft).connect(all)
  wind.start()
  gust.start()
  const next = () => {
    bell = setTimeout(() => { ring(c, all); next() }, 9000 + Math.random() * 12000)
  }
  next()
}
export function stopWorld() {
  clearTimeout(bell)
  ctx?.close().catch(() => undefined)
  ctx = undefined
}
