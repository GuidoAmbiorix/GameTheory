import { ref } from 'vue'

// Voz del propio dispositivo: gratis y sin conexión, si el sistema trae el idioma instalado.
const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : undefined
const voices = ref<SpeechSynthesisVoice[]>([])
const load = () => (voices.value = synth?.getVoices() ?? [])
load()
synth?.addEventListener?.('voiceschanged', load)

const norm = (s: string) => s.replace('_', '-').toLowerCase()
const pick = (lang: string) => {
  const mine = voices.value.filter((v) => norm(v.lang) === norm(lang))
  const near = mine.length ? mine : voices.value.filter((v) => norm(v.lang).startsWith(norm(lang).split('-')[0]))
  return near.find((v) => /natural|neural|premium|enhanced|google/i.test(v.name)) ?? near[0]
}
export const hasVoice = (lang: string) => !!pick(lang)

// Frases ya grabadas: tienen preferencia sobre la voz del dispositivo, que queda de respaldo.
const clips = ref<Record<string, string>>({})
const bare = (text: string) => text.replace(/\s/g, '')
export const setClips = (map: Record<string, string>, base: string) => { clips.value = { ...clips.value, ...Object.fromEntries(Object.entries(map).map(([t, f]) => [t, `${base}${f}.m4a`])) } }
export const canSay = (text: string, lang: string) => bare(text) in clips.value || hasVoice(lang)
// Un solo reproductor: el iPhone solo deja sonar sin tocar al que ya sonó con un toque.
let player: HTMLAudioElement | undefined
let ended: (() => void) | undefined
export function stopSpeaking() {
  synth?.cancel()
  player?.pause()
  ended?.()
  ended = undefined
}
function playClip(src: string, rate: number): Promise<boolean> {
  const p = (player ??= new Audio())
  return new Promise((done) => {
    ended = () => done(true)
    p.onended = () => done(true)
    p.onerror = () => done(false)
    p.src = src
    p.defaultPlaybackRate = p.playbackRate = rate
    p.play().catch((e) => done(e?.name === 'AbortError'))
  })
}

/** Lee en voz alta y avisa al terminar. `who` elige la voz grabada de un personaje. Los espacios entre palabras son ayuda visual: en japonés cortarían la entonación. */
export function speak(text: string, lang: string, rate = 0.95, who = ''): Promise<void> {
  const clip = clips.value[`${who}|${bare(text)}`] ?? clips.value[bare(text)]
  if (clip) {
    stopSpeaking()
    // La grabación ya va pausada: solo se frena cuando se pide despacio.
    return playClip(clip, rate < 0.8 ? 0.75 : 1).then((ok) => (ok ? undefined : speakLive(text, lang, rate)))
  }
  player?.pause()
  return speakLive(text, lang, rate)
}
function speakLive(text: string, lang: string, rate: number): Promise<void> {
  const voice = pick(lang)
  if (!synth || !voice) return Promise.resolve()
  synth.cancel()
  const u = new SpeechSynthesisUtterance(/^(ja|zh)/.test(lang) ? text.replace(/\s/g, '') : text)
  u.voice = voice
  u.lang = voice.lang
  u.rate = rate
  return new Promise((done) => {
    u.onend = u.onerror = () => done()
    synth.speak(u)
  })
}
