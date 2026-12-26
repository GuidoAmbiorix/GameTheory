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
export const stopSpeaking = () => synth?.cancel()

/** Lee en voz alta y avisa al terminar. Los espacios entre palabras son ayuda visual: en japonés cortarían la entonación. */
export function speak(text: string, lang: string, rate = 0.95): Promise<void> {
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
